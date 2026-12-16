'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, API, getToken } from '@/lib/api';
type Chat={_id:string;title:string}; type Msg={_id?:string;role:string;content:string};
export default function ChatPage(){
 const router=useRouter(); const [chats,setChats]=useState<Chat[]>([]); const [active,setActive]=useState(''); const [messages,setMessages]=useState<Msg[]>([]); const [text,setText]=useState(''); const [busy,setBusy]=useState(false); const [error,setError]=useState(''); const [user,setUser]=useState<any>(null);
 useEffect(()=>{const t=getToken();if(!t){router.replace('/');return}setUser(JSON.parse(localStorage.getItem('chatbot_user')||'{}'));loadChats()},[]);
 async function loadChats(){try{const rows=await api('/chat/conversations');setChats(rows);if(rows.length&&!active)openChat(rows[0]._id)}catch(e:any){setError(e.message)}}
 async function openChat(id:string){setActive(id);try{const d=await api(`/chat/conversations/${id}`);setMessages(d.messages)}catch(e:any){setError(e.message)}}
 async function newChat(){try{const c=await api('/chat/conversations',{method:'POST'});setChats(v=>[c,...v]);setActive(c._id);setMessages([])}catch(e:any){setError(e.message)}}
 async function send(e:React.FormEvent){
  e.preventDefault();if(!text.trim()||busy)return;let id=active;if(!id){const c=await api('/chat/conversations',{method:'POST'});id=c._id;setActive(id);setChats(v=>[c,...v])}
  const content=text.trim();setText('');setBusy(true);setError('');setMessages(v=>[...v,{role:'user',content},{role:'assistant',content:''}]);
  try{
   const response=await fetch(`${API}/chat/conversations/${id}/messages`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${getToken()}`},body:JSON.stringify({message:content})});
   if(!response.ok||!response.body)throw new Error('Unable to start response');
   const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='',answer='';
   while(true){
    const {value,done}=await reader.read();if(done)break;
    buffer+=decoder.decode(value,{stream:true});const events=buffer.split('\n\n');buffer=events.pop()||'';
    for(const ev of events){
     const line=ev.split('\n').find(x=>x.startsWith('data:'));if(!line)continue;
     const raw=line.slice(5).trim();if(raw==='[DONE]')continue;
     let item:{message?:string;text?:string};
     try{item=JSON.parse(raw)}catch{continue}
     if(ev.split('\n').some(x=>x.trim()==='event: error'))throw new Error(item.message||'Chat failed');
     answer+=item.text||'';setMessages(v=>{const copy=[...v];copy[copy.length-1]={role:'assistant',content:answer};return copy});
    }
   }
   await loadChats();
  }catch(err:any){setError(err.message);setMessages(v=>v.slice(0,-1))}finally{setBusy(false)}
 }
 async function remove(id:string){if(!confirm('Delete this conversation?'))return;await api(`/chat/conversations/${id}`,{method:'DELETE'});const next=chats.filter(c=>c._id!==id);setChats(next);if(active===id){setActive(next[0]?next[0]._id:'');setMessages([]);if(next[0])openChat(next[0]._id)}}
 function logout(){localStorage.removeItem('chatbot_token');localStorage.removeItem('chatbot_user');router.push('/')}
 return <div className="shell"><aside className="sidebar"><div className="brand">✦ AstraChat</div><button className="sidebtn" onClick={newChat}>＋ New chat</button><div className="muted" style={{color:'#9ca3af',marginTop:14}}>RECENT CHATS</div><div style={{overflowY:'auto',flex:1}}>{chats.map(c=><div key={c._id} className={`chatlink ${active===c._id?'active':''}`} onClick={()=>openChat(c._id)} title={c.title}>{c.title}<button onClick={e=>{e.stopPropagation();remove(c._id)}} style={{float:'right',background:'none',border:0,color:'#9ca3af'}}>×</button></div>)}</div><button className="sidebtn" onClick={()=>router.push('/admin')}>Admin dashboard</button><button className="sidebtn" onClick={logout}>Sign out</button></aside><main className="main"><header className="topbar"><strong>AI Assistant</strong><span className="muted">{user?.email||''}</span></header><section className="content"><div className="messages">{messages.length===0?<div className="welcome"><h1>What can I help with?</h1><p className="muted">Ask a question, explore an idea, or get help with your work.</p></div>:messages.map((m,i)=><div key={m._id||i} className={`bubble ${m.role==='user'?'user':'assistant'}`}><strong>{m.role==='user'?'You':'AstraChat'}</strong><div>{m.content|| (busy?'Thinking…':'')}</div></div>)}</div>{error&&<p className="danger">{error}</p>}<form className="composer" onSubmit={send}><textarea value={text} onChange={e=>setText(e.target.value)} placeholder="Message AstraChat..." onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();(e.currentTarget.form as HTMLFormElement)?.requestSubmit()}}}/><button className="primary" disabled={busy||!text.trim()}>{busy?'…':'Send'}</button></form><p className="muted" style={{textAlign:'center'}}>AI can make mistakes. Verify important information.</p></section></main></div>
}
