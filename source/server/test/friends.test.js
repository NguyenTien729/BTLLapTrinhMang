const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const {io:client}=require('socket.io-client');
const {startDatabase,stopDatabase}=require('./helpers/database');
process.env.JWT_SECRET='friendship-tests-only-secret-of-at-least-32-bytes';
const app=require('../src/app');
const User=require('../src/models/User'),Conversation=require('../src/models/Conversation'),Friendship=require('../src/models/Friendship');
const {issueToken}=require('../src/controllers/authController');
let server,io,base,a,b,c;const sockets=[];
async function api(route,user,{method='GET',body}={}){
 const response=await fetch(base+'/api'+route,{method,headers:{...(user?{Authorization:'Bearer '+issueToken(user)}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
 return {status:response.status,body:await response.json()};
}
async function connect(user){const s=client(base,{auth:{token:issueToken(user)},transports:['websocket'],reconnection:false});sockets.push(s);await new Promise((resolve,reject)=>{s.once('connect',resolve);s.once('connect_error',reject);});return s;}
const once=(s,event)=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('Missing '+event)),4000);s.once(event,value=>{clearTimeout(timer);resolve(value);});});
const emit=(s,event,payload)=>new Promise((resolve,reject)=>s.timeout(4000).emit(event,payload,(e,r)=>e?reject(e):resolve(r)));
const listing=async user=>(await api('/conversations',user)).body.data;
before(async()=>{
 await startDatabase();await Promise.all([User.init(),Conversation.init(),Friendship.init()]);
 [a,b,c]=await User.create(['alice','bob','carol'].map(username=>({username,email:username+'@example.com',passwordHash:'test-only'})));
 server=require('node:http').createServer(app);io=require('../src/socket')(server);app.set('io',io);
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));base='http://127.0.0.1:'+server.address().port;
});
after(async()=>{sockets.forEach(s=>s.close());if(io)await new Promise(resolve=>io.close(resolve));if(server?.listening)await new Promise(resolve=>server.close(resolve));await stopDatabase();});
test('legacy conversations remain accepted; new strangers are classified separately for each member',async()=>{
 const legacy=await Conversation.create({type:'direct',members:[a._id,c._id]});
 assert.equal((await listing(c)).find(row=>String(row._id)===String(legacy._id)).isStranger,false);
 const sa=await connect(a),sb=await connect(b);
 const recipientView=once(sb,'conversation:updated');
 const created=await api('/conversations',a,{method:'POST',body:{recipientId:String(b._id)}});
 const id=created.body.data._id;
 assert.equal(created.body.data.isStranger,false);assert.equal((await recipientView).isStranger,true);
 await api('/messages',a,{method:'POST',body:{conversationId:id,text:'hello'}});
 assert.equal((await listing(b)).find(row=>row._id===id).isStranger,true);
 await api('/messages/'+id,b);
 await emit(sb,'message:seen',{conversationId:id});
 assert.equal((await listing(b)).find(row=>row._id===id).isStranger,true);
 const invalid=await api('/messages',b,{method:'POST',body:{conversationId:id,text:''}});
 assert.equal(invalid.status,400);
 assert.equal((await listing(b)).find(row=>row._id===id).isStranger,true);
 const changed=once(sb,'conversation:inbox');
 const reply=await emit(sb,'message:send',{conversationId:id,text:'reply',clientTempId:'reply-key'});
 assert.equal(reply.success,true);assert.equal((await changed).isStranger,false);
 assert.equal((await listing(b)).find(row=>row._id===id).isStranger,false);
 assert.equal(await Friendship.countDocuments(),0);
 // Reading and replying do not create a friendship automatically.
 assert.equal((await api('/friends',a)).body.data.length,0);
});
test('invitations are unique, private, and can only be accepted by the recipient',async()=>{
 assert.equal((await api('/friends')).status,401);
 assert.equal((await api('/friends/requests',a,{method:'POST',body:{recipientId:String(a._id)}})).status,400);
 assert.equal((await api('/conversations',a,{method:'POST',body:{recipientId:String(a._id).toUpperCase()}})).status,400);
 const invites=await Promise.all(Array.from({length:5},()=>api('/friends/requests',a,{method:'POST',body:{recipientId:String(b._id)}})));
 assert.ok(invites.every(r=>[200,201].includes(r.status)));
 assert.equal(await Friendship.countDocuments(),1);
 assert.equal((await api('/friends/requests',a,{method:'POST',body:{recipientId:String(b._id).toUpperCase()}})).body.data._id,invites[0].body.data._id);
 const id=invites[0].body.data._id;
 assert.equal((await api('/friends/requests',b)).body.data.length,1);
 assert.equal((await api('/friends/requests',c)).body.data.length,0);
 assert.equal((await api('/friends/requests/'+id+'/accept',a,{method:'POST'})).status,404);
 assert.equal((await api('/friends/requests/'+id+'/accept',c,{method:'POST'})).status,404);
 assert.equal((await api('/friends/requests/'+id,c,{method:'DELETE'})).status,404);
 const sb=await connect(b),updated=once(sb,'friends:changed');
 assert.equal((await api('/friends/requests/'+id+'/accept',b,{method:'POST'})).status,200);await updated;
 assert.equal((await api('/friends',a)).body.data.length,1);
 assert.equal((await api('/friends/requests',b)).body.data.length,0);
 assert.equal((await api('/friends/'+String(a._id),b,{method:'DELETE'})).status,200);
 const direct=await Conversation.findDirectConversation(a._id,b._id);
 assert.equal((await listing(b)).find(row=>String(row._id)===String(direct._id)).isStranger,false);
});
test('accepting a friendship promotes an unanswered stranger conversation and future chats',async()=>{
 // Remove the legacy fixture so this pair can exercise the new policy.
 await Conversation.deleteMany({type:'direct',members:{$all:[a._id,c._id]}});
 const created=await api('/conversations',a,{method:'POST',body:{recipientId:String(c._id)}}),id=created.body.data._id;
 await api('/messages',a,{method:'POST',body:{conversationId:id,text:'request'}});
 assert.equal((await listing(c)).find(row=>row._id===id).isStranger,true);
 const invitation=(await api('/friends/requests',a,{method:'POST',body:{recipientId:String(c._id)}})).body.data;
 const sc=await connect(c),changed=once(sc,'conversation:inbox');
 assert.equal((await api('/friends/requests/'+invitation._id+'/accept',c,{method:'POST'})).status,200);
 assert.equal((await changed).isStranger,false);
 assert.equal((await listing(c)).find(row=>row._id===id).isStranger,false);
 await Conversation.deleteOne({_id:id});
 const later=await api('/conversations',a,{method:'POST',body:{recipientId:String(c._id)}});
 assert.equal((await listing(c)).find(row=>row._id===later.body.data._id).isStranger,false);
});
test('pending invitations can be cancelled or declined without accepting a chat',async()=>{
 let row=(await api('/friends/requests',b,{method:'POST',body:{recipientId:String(c._id)}})).body.data;
 assert.equal((await api('/friends/requests/'+row._id,c,{method:'DELETE'})).status,200);
 row=(await api('/friends/requests',b,{method:'POST',body:{recipientId:String(c._id)}})).body.data;
 assert.equal((await api('/friends/requests/'+row._id,b,{method:'DELETE'})).status,200);
 assert.equal((await api('/friends/requests/'+row._id+'/accept',c,{method:'POST'})).status,404);
});
test('REST attachment replies also accept the conversation without creating a friendship',async()=>{
 const d=await User.create({username:'dave',email:'dave@example.com',passwordHash:'test-only'});
 const created=await api('/conversations',b,{method:'POST',body:{recipientId:String(d._id)}}),id=created.body.data._id;
 assert.equal((await listing(d)).find(row=>row._id===id).isStranger,true);
 const form=new FormData();form.append('file',new Blob(['reply'],{type:'text/plain'}),'reply.txt');
 const response=await fetch(base+'/api/uploads',{method:'POST',headers:{Authorization:'Bearer '+issueToken(d)},body:form});
 assert.equal(response.status,201);
 const file=(await response.json()).data;
 try{
  const sent=await api('/messages',d,{method:'POST',body:{conversationId:id,attachments:[{url:file.url}]}});
  assert.equal(sent.status,201);
  assert.equal((await listing(d)).find(row=>row._id===id).isStranger,false);
  assert.equal((await api('/friends',d)).body.data.length,0);
 }finally{await require('node:fs/promises').unlink(require('node:path').join(__dirname,'../uploads',require('node:path').basename(file.url)));}
});
test('group additions require accepted friendships with the administrator and reject mixed batches atomically',async()=>{
 const d=await User.findOne({username:'dave'});
 const e=await User.create({username:'erin',email:'erin@example.com',passwordHash:'test-only'});
 const group=await Conversation.create({type:'group',members:[a._id,b._id,c._id],admin:a._id});
 const add=ids=>api('/conversations/'+group._id,a,{method:'PATCH',body:{addMembers:ids.map(String)}});
 assert.equal((await add([d._id])).status,403);
 const invitation=(await api('/friends/requests',a,{method:'POST',body:{recipientId:String(d._id)}})).body.data;
 assert.equal((await add([d._id])).status,403);
 await api('/friends/requests/'+invitation._id+'/accept',d,{method:'POST'});
 assert.equal((await add([d._id,e._id])).status,403);
 assert.equal((await Conversation.findById(group._id)).members.length,3);
 assert.equal((await add([d._id])).status,200);
 assert.equal((await Conversation.findById(group._id)).members.length,4);
 await api('/conversations/'+group._id,a,{method:'PATCH',body:{removeMembers:[String(d._id)]}});
 await api('/friends/'+String(d._id),a,{method:'DELETE'});
 assert.equal((await add([d._id])).status,403);
 assert.equal((await Conversation.findById(group._id)).members.length,3);
});
