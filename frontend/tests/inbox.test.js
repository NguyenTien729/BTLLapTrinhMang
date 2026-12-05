import {test} from 'node:test';
import assert from 'node:assert/strict';
import {inConversationFilter} from '../src/utils/inbox.js';
import {toConversation} from '../src/services/chat.js';
test('strangers are excluded from all, unread and groups and have their own filter',()=>{
 const stranger={type:'direct',isStranger:true,unread:3};
 assert.equal(inConversationFilter(stranger,'strangers'),true);
 for(const tab of ['all','unread','groups'])assert.equal(inConversationFilter(stranger,tab),false);
 const accepted={...stranger,isStranger:false};
 assert.equal(inConversationFilter(accepted,'strangers'),false);
 assert.equal(inConversationFilter(accepted,'all'),true);
 assert.equal(inConversationFilter(accepted,'unread'),true);
 assert.equal(inConversationFilter({type:'group'},'groups'),true);
});
test('a stale conversation snapshot cannot turn an accepted conversation back into a stranger',()=>{
 const raw={_id:'c1',members:['a','b'],type:'direct',isStranger:true};
 assert.equal(toConversation(raw).isStranger,true);
 assert.equal(toConversation(raw,{messages:[],isStranger:false}).isStranger,false);
 assert.equal(toConversation({...raw,isStranger:false},{messages:[],isStranger:true}).isStranger,false);
});
