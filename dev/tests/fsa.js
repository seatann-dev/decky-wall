// In-memory File System Access API mock (enough for the selector).
const { File } = require("buffer");
class FH { constructor(name, data){ this.kind="file"; this.name=name; this.data=Buffer.from(data||""); this.mtime=Date.now(); }
  async getFile(){ return new File([this.data], this.name); }
  async createWritable(){ const self=this, parts=[]; let closed=false; return {
    async write(ch){ if(typeof ch==="string") parts.push(Buffer.from(ch)); else if(ch instanceof ArrayBuffer) parts.push(Buffer.from(ch)); else if(ArrayBuffer.isView(ch)) parts.push(Buffer.from(ch.buffer, ch.byteOffset, ch.byteLength)); else if(ch && typeof ch.arrayBuffer==="function") parts.push(Buffer.from(await ch.arrayBuffer())); else throw new Error("bad chunk"); },
    async close(){ if(closed) return; closed=true; self.data=Buffer.concat(parts); self.mtime=Date.now(); },
    async abort(){ closed=true; } }; }
  async queryPermission(){ return "granted"; } async requestPermission(){ return "granted"; } }
class DH { constructor(name){ this.kind="directory"; this.name=name; this.kids=new Map(); }
  async getDirectoryHandle(n,o){ const k=this.kids.get(n); if(k){ if(k.kind!=="directory"){ const e=new Error("type"); e.name="TypeMismatchError"; throw e; } return k; } if(o&&o.create){ const d=new DH(n); this.kids.set(n,d); return d; } const e=new Error("not found: "+n); e.name="NotFoundError"; throw e; }
  async getFileHandle(n,o){ if(/[\/\\]/.test(n)||n===".."||n==="."){ const e=new TypeError("bad name "+n); throw e; } const k=this.kids.get(n); if(k){ if(k.kind!=="file"){ const e=new Error("type"); e.name="TypeMismatchError"; throw e; } return k; } if(o&&o.create){ const f=new FH(n); this.kids.set(n,f); return f; } const e=new Error("not found: "+n); e.name="NotFoundError"; throw e; }
  async removeEntry(n,o){ const k=this.kids.get(n); if(!k){ const e=new Error("nf"); e.name="NotFoundError"; throw e; } if(k.kind==="directory"&&k.kids.size&&!(o&&o.recursive)){ const e=new Error("not empty"); e.name="InvalidModificationError"; throw e; } this.kids.delete(n); }
  async *entries(){ for(const [n,h] of [...this.kids]) yield [n,h]; }
  async queryPermission(){ return "granted"; } async requestPermission(){ return "granted"; }
  // helpers
  put(path, data){ const ps=path.split("/"); let d=this; for(let i=0;i<ps.length-1;i++){ let k=d.kids.get(ps[i]); if(!k){ k=new DH(ps[i]); d.kids.set(ps[i],k); } d=k; } const f=new FH(ps[ps.length-1], data); d.kids.set(ps[ps.length-1], f); return f; }
  get(path){ const ps=path.split("/"); let d=this; for(const p of ps){ if(!d||!d.kids) return null; d=d.kids.get(p); } return d||null; }
  text(path){ const f=this.get(path); return f&&f.kind==="file"?f.data.toString("utf8"):null; }
  list(path){ const d=path?this.get(path):this; return d?[...d.kids.keys()].sort():null; } }
module.exports = { DH, FH };
