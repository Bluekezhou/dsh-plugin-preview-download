window.__ModuleLoader__.load({id:'dsh-plugin-preview-download',factory(require){
  const {createElement:h,useState,useRef,useEffect}=require('react');
  const slot='sidebar.right.tab.document.actions', ns='preview-download';
  const copy={zh:{save:'下载原文件',busy:'正在读取文件…',retry:'下载失败，点此重试',large:'文件超过当前下载大小限制',again:'保存文件'},en:{save:'Download original file',busy:'Reading file…',retry:'Download failed. Retry',large:'File exceeds the download size limit',again:'Save file'}};
  const glyph=h('svg',{viewBox:'0 0 24 24',width:15,height:15,fill:'none',stroke:'currentColor',strokeWidth:1.7,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true},h('path',{d:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4'}));
  const css='.dsh-preview-download,.dsh-preview-download:visited{display:inline-flex;align-items:center;justify-content:center;min-width:28px;min-height:28px;padding:6px;box-sizing:border-box;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;line-height:1;text-decoration:none;cursor:pointer}@media(hover:hover){.dsh-preview-download:hover{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-interactive-bg-hover)}}';
  // Each download owns its own grace period: a second click must not revoke the first URL.
  function downloadUrls(){
    const held=new Map();
    function release(href){
      if(!held.has(href))return;
      const timer=held.get(href);if(timer!==null)clearTimeout(timer);
      held.delete(href);URL.revokeObjectURL(href);
    }
    return {
      create(blob){const href=URL.createObjectURL(blob);held.set(href,null);return href;},
      consumed(href){if(held.get(href)===null)held.set(href,setTimeout(()=>release(href),1000));},
      release,
      dispose(){for(const href of held.keys())release(href);},
    };
  }
  function Download({absolutePath,sessionId,t,read}){
    const [phase,set]=useState('save'),[url,setUrl]=useState('');
    const task=useRef(null),[urls]=useState(downloadUrls);
    useEffect(()=>()=>{task.current?.abort();urls.dispose();},[urls]);
    const filename=absolutePath.split(/[\\/]/).pop()||'download';
    async function save(){
      if(task.current)return;const c=new AbortController();task.current=c;set('busy');let href;
      try{const result=await read(sessionId,absolutePath,{},c.signal);if(c.signal.aborted)return;
        if(!result.ok){set(result.error?.code==='workspace-file/too-large'?'large':'retry');return;}
        const blob=new Blob([result.value.data],{type:'application/octet-stream'});
        href=urls.create(blob);
        if(navigator.userActivation && !navigator.userActivation.isActive){setUrl(href);set('again');return;}
        const a=document.createElement('a');a.href=href;a.download=filename;a.click();urls.consumed(href);set('save');
      }catch{urls.release(href);if(!c.signal.aborted)set('retry');}finally{task.current=null;}
    }
    const attrs={className:'dsh-preview-download',title:t(phase),'aria-label':`${t(phase)}: ${filename}`};
    if(url)return h('a',{...attrs,href:url,download:filename,onClick:()=>{urls.consumed(url);setUrl('');set('save');}},glyph,h('small',null,t('again')));
    return h('button',{...attrs,type:'button',onClick:save,disabled:phase==='busy'},glyph,phase==='retry'||phase==='large'?h('small',{role:'status'},t(phase)):null);
  }
  return {inject:['slots','locale','remote','remote.workspaceFiles'],apply(ctx){
    ctx.effect(()=>ctx.locale.register(ns,copy));
    const read=(...args)=>ctx.remote.workspaceFiles.readBytes(...args);
    ctx.slots.inject(slot,()=>ctx.slots.register({name:slot,id:'download-original',order:-10,locale:ns},p=>p.absolutePath?h('span',{style:{display:'contents'}},h('style',null,css),h(Download,{...p,key:JSON.stringify([p.sessionId,p.absolutePath]),read})):null));
  }};
}});
