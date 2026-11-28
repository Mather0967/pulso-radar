import{a3 as u,r as b,y as h}from"./index-Llsj0Zja.js";/**
 * @license lucide-react v0.447.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const v=u("Check",[["path",{d:"M20 6 9 17l-5-5",key:"1gmf2c"}]]);var z=Object.defineProperty,y=(e,r)=>z(e,"name",{value:r,configurable:!0});function S(e){const[r,i]=b.useState(void 0);return h(()=>{if(e){i({width:e.offsetWidth,height:e.offsetHeight});let o=0;const c=new ResizeObserver(t=>{if(!Array.isArray(t)||!t.length)return;const f=t[0];window.cancelAnimationFrame(o),o=window.requestAnimationFrame(()=>{let s,a;if("borderBoxSize"in f){const n=f.borderBoxSize,d=Array.isArray(n)?n[0]:n;s=d.inlineSize,a=d.blockSize}else s=e.offsetWidth,a=e.offsetHeight;i({width:s,height:a})})});return c.observe(e,{box:"border-box"}),()=>{window.cancelAnimationFrame(o),c.unobserve(e)}}else i(void 0)},[e]),r}y(S,"useSize");export{v as C,S as u};
