/* TEST ONLY. A deterministic event-compatible RTCPeerConnection double
   over BroadcastChannel; never loaded by production or required at runtime.
   It verifies UI, code exchange, peer identity and game message integration
   when the sandbox cannot enumerate native interfaces. */
(()=>{
  const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,'0')).join('');
  const event=(name,props={})=>Object.assign(new Event(name),props);
  class Channel extends EventTarget{
    constructor(pc,label){super();this.pc=pc;this.label=label;this.readyState='connecting';this.bufferedAmount=0;}
    open(){if(this.readyState==='connecting'){this.readyState='open';this.dispatchEvent(event('open'));}}
    send(data){if(this.readyState!=='open')throw Error('Mock channel closed');this.pc.send('message',{data});}
    close(){if(this.readyState==='closed')return;this.readyState='closed';this.pc.send('close');this.dispatchEvent(event('close'));}
    remoteClose(){if(this.readyState==='closed')return;this.readyState='closed';this.dispatchEvent(event('close'));}
  }
  class MockPeer extends EventTarget{
    constructor(config){super();this.config=config;this.id=uid();this.remote=null;this.dc=null;this.localDescription=null;this.remoteDescription=null;this.iceGatheringState='new';this.connectionState='new';this.signalingState='stable';this.closed=false;
      this.bc=new BroadcastChannel('mb-test-rtc');
      this.bc.onmessage=ev=>{
        const m=ev.data;if(m.target!==this.id||m.sender!==this.remote||this.closed)return;
        if(m.kind==='open'){
          this.send('ack');this.connectionState='connected';this.dispatchEvent(event('connectionstatechange'));this.dc.open();
        }else if(m.kind==='ack'){
          this.connectionState='connected';this.dispatchEvent(event('connectionstatechange'));this.dc.open();
        }else if(m.kind==='message'){this.dc?.dispatchEvent(event('message',{data:m.data}));}
        else if(m.kind==='close'){this.dc?.remoteClose();}
      };
    }
    send(kind,extra={}){if(!this.closed&&this.remote)this.bc.postMessage({sender:this.id,target:this.remote,kind,...extra});}
    createDataChannel(label){this.dc=new Channel(this,label);return this.dc;}
    description(type){return {type,sdp:'v=0\r\na=x-mb-test-id:'+this.id+'\r\na=candidate:1 1 UDP 1 127.0.0.1 12345 typ host\r\n'};}
    async createOffer(){return this.description('offer');}
    async createAnswer(){return this.description('answer');}
    async setLocalDescription(d){this.localDescription=d;this.signalingState=d.type==='offer'?'have-local-offer':'stable';this.iceGatheringState='complete';this.dispatchEvent(event('icegatheringstatechange'));}
    async setRemoteDescription(d){
      this.remoteDescription=d;const m=d.sdp.match(/a=x-mb-test-id:([a-f0-9]+)/);if(!m)throw Error('Mock SDP invalid');this.remote=m[1];
      if(d.type==='offer'){
        this.signalingState='have-remote-offer';this.dc=new Channel(this,'game');
        this.dispatchEvent(event('datachannel',{channel:this.dc}));
      }else{this.signalingState='stable';this.send('open');}
    }
    close(){if(this.closed)return;this.send('close');this.closed=true;this.connectionState='closed';this.bc.close();this.dispatchEvent(event('connectionstatechange'));}
  }
  window.RTCPeerConnection=MockPeer;
})();
