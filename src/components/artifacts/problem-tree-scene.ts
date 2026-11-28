// @ts-nocheck
import { TREE_SILHOUETTE_PATH } from './problem-tree-silhouette';
export function initProblemTree() {
  'use strict';
  var NS='http://www.w3.org/2000/svg';
  var WOOD='#7A4E28';
  var ROOT_FILL='#8A5E35';
  var F_FRONT='#A3E653', F_MID='#7FC93F', F_DEEP='#4E9B2B', F_DEEP2='#3F8223', F_HI='#D7F8A0';
  var BARKLINE='#4A2E17';

  /* deterministic RNG */
  function P(seed){
    return function(){
      seed|=0; seed=seed+0x6D2B79F5|0;
      var t=Math.imul(seed^seed>>>15,1|seed);
      t=t+Math.imul(t^t>>>7,61|t)^t;
      return((t^t>>>14)>>>0)/4294967296;
    };
  }

  function build(){
    var svg=document.getElementById('ptreeScene');
    if(!svg)return;
    while(svg.firstChild)svg.removeChild(svg.firstChild);

    function el(n,a,p){var e=document.createElementNS(NS,n);for(var k in a)e.setAttribute(k,a[k]);(p||svg).appendChild(e);return e;}

    /* ---------- defs ---------- */
    var defs=el('defs',{});
    defs.innerHTML=
      '<linearGradient id="gTrunk" gradientUnits="userSpaceOnUse" x1="680" y1="0" x2="940" y2="0">'+
        '<stop offset="0" stop-color="#5C3A1F"/><stop offset=".38" stop-color="#8A5A33"/>'+
        '<stop offset=".72" stop-color="#7A4E28"/><stop offset="1" stop-color="#46301B"/></linearGradient>'+
      '<linearGradient id="gRoot" gradientUnits="userSpaceOnUse" x1="600" y1="0" x2="1050" y2="0">'+
        '<stop offset="0" stop-color="#6E4A26"/><stop offset=".5" stop-color="#8A5E35"/>'+
        '<stop offset="1" stop-color="#5C3E20"/></linearGradient>'+
      '<pattern id="pSoil" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">'+
        '<rect width="18" height="18" fill="#F5ECD9"/><line x1="0" y1="0" x2="0" y2="18" stroke="#E8DABC" stroke-width="2.5"/></pattern>'+
      '<filter id="fRough" x="-12%" y="-12%" width="124%" height="124%">'+
        '<feTurbulence type="fractalNoise" baseFrequency="0.028" numOctaves="3" seed="11" result="n"/>'+
        '<feDisplacementMap in="SourceGraphic" in2="n" scale="13" xChannelSelector="R" yChannelSelector="G"/></filter>'+
      '<filter id="fRoughR" x="-8%" y="-8%" width="116%" height="116%">'+
        '<feTurbulence type="fractalNoise" baseFrequency="0.034" numOctaves="2" seed="7" result="n"/>'+
        '<feDisplacementMap in="SourceGraphic" in2="n" scale="6" xChannelSelector="R" yChannelSelector="G"/></filter>'+
      '<filter id="fWoodOutline" x="-4%" y="-4%" width="108%" height="108%">'+
        '<feMorphology in="SourceAlpha" operator="dilate" radius="2" result="outer"/>'+
        '<feFlood flood-color="#000" result="ink"/>'+
        '<feComposite in="ink" in2="outer" operator="in" result="outline"/>'+
        '<feMerge><feMergeNode in="outline"/><feMergeNode in="SourceGraphic"/></feMerge></filter>';

    /* ---------- helpers ---------- */
    function cubicPt(p0,p1,p2,p3,t){
      var u=1-t;
      return [u*u*u*p0[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t*t*t*p3[0],
              u*u*u*p0[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t*t*t*p3[1]];
    }
    /* tapered filled limb: thick at start, thin at tip */
    function limb(parent,p0,p1,p2,p3,w0,w1,fill,sw,n,pe){
      n=n||26;
      var pts=[],i;
      for(i=0;i<=n;i++)pts.push(cubicPt(p0,p1,p2,p3,i/n));
      var L=[],R=[];
      for(i=0;i<pts.length;i++){
        var a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];
        var dx=b[0]-a[0],dy=b[1]-a[1],len=Math.sqrt(dx*dx+dy*dy)||1;
        var nx=-dy/len,ny=dx/len;
        var w=(w0+(w1-w0)*Math.pow(i/(pts.length-1),pe||1))/2;
        L.push((pts[i][0]+nx*w).toFixed(1)+' '+(pts[i][1]+ny*w).toFixed(1));
        R.push((pts[i][0]-nx*w).toFixed(1)+' '+(pts[i][1]-ny*w).toFixed(1));
      }
      var d='M'+L[0];
      for(i=1;i<L.length;i++)d+='L'+L[i];
      for(i=R.length-1;i>=0;i--)d+='L'+R[i];
      el('path',{d:d+'Z',fill:fill,stroke:sw?'#000':'none','stroke-width':sw,'stroke-linejoin':'round'},parent);
      /* subtle underside shading line */
      var mid=[];for(i=0;i<=8;i++)mid.push(cubicPt(p0,p1,p2,p3,i/8));
      var sd='M'+mid[0][0].toFixed(1)+' '+mid[0][1].toFixed(1);
      for(i=1;i<mid.length;i++)sd+='L'+mid[i][0].toFixed(1)+' '+mid[i][1].toFixed(1);
      el('path',{d:sd,fill:'none',stroke:BARKLINE,'stroke-width':w0*.09,'opacity':.3,'stroke-linecap':'round'},parent);
    }
    function strokeCurve(parent,p0,p1,p2,p3,w,color,op){
      var mid=[],i;for(i=0;i<=10;i++)mid.push(cubicPt(p0,p1,p2,p3,i/10));
      var d='M'+mid[0][0].toFixed(1)+' '+mid[0][1].toFixed(1);
      for(i=1;i<mid.length;i++)d+='L'+mid[i][0].toFixed(1)+' '+mid[i][1].toFixed(1);
      el('path',{d:d,fill:'none',stroke:color,'stroke-width':w,'opacity':op,'stroke-linecap':'round'},parent);
    }
    /* organic wobbly blob */
    function blob(parent,cx,cy,rx,ry,rand,fill,sw){
      var a1=rand()*6.283,a2=rand()*6.283,a3=rand()*6.283;
      var d='',i;
      for(i=0;i<=64;i++){
        var th=i/64*6.28318;
        var m=1+.13*Math.sin(3*th+a1)+.08*Math.sin(7*th+a2)+.045*Math.sin(11*th+a3);
        var x=cx+Math.cos(th)*rx*m, y=cy+Math.sin(th)*ry*m;
        d+=(i===0?'M':'L')+x.toFixed(1)+' '+y.toFixed(1);
      }
      el('path',{d:d+'Z',fill:fill,stroke:'#000','stroke-width':sw||3,'stroke-linejoin':'round'},parent);
    }
    function leaf(parent,x,y,s,rot,fill){
      var g=el('g',{transform:'translate('+x+' '+y+') rotate('+rot+') scale('+s+')'},parent);
      el('path',{d:'M0 -11 C 5 -8 5.5 6 0 11 C -5.5 6 -5 -8 0 -11 Z',fill:fill,stroke:'#000','stroke-width':1.8,'stroke-linejoin':'round'},g);
      el('path',{d:'M0 -6.5 L 0 6',stroke:'#000','stroke-width':1.1,fill:'none','opacity':.55},g);
    }
    function tuft(parent,cx,cy,rand){
      var g=el('g',{},parent);
      blob(g,cx+13,cy+9,17,14,rand,F_DEEP,2.4);
      blob(g,cx-12,cy+10,15,12,rand,F_MID,2.4);
      blob(g,cx,cy,22,18,rand,F_FRONT,2.6);
      leaf(g,cx-24,cy-6,0.9,-38,F_MID);
      leaf(g,cx+25,cy-2,0.85,30,F_DEEP);
    }
    function grass(parent,x,y,s){
      var g=el('g',{transform:'translate('+x+' '+y+') scale('+s+')'},parent);
      el('path',{d:'M0 0 C -1 -7 -5 -12 -9 -16',fill:'none',stroke:F_DEEP2,'stroke-width':2.4,'stroke-linecap':'round'},g);
      el('path',{d:'M0 0 C 0 -8 1 -14 2 -19',fill:'none',stroke:F_MID,'stroke-width':2.4,'stroke-linecap':'round'},g);
      el('path',{d:'M0 0 C 2 -6 6 -10 10 -14',fill:'none',stroke:F_DEEP,'stroke-width':2.4,'stroke-linecap':'round'},g);
    }
    function flower(parent,x,y,fill){
      var g=el('g',{transform:'translate('+x+' '+y+')'},parent);
      el('path',{d:'M0 0 C -1 -7 0 -13 0 -17',fill:'none',stroke:F_DEEP2,'stroke-width':2.4,'stroke-linecap':'round'},g);
      el('circle',{cx:0,cy:-22,r:7.5,fill:fill,stroke:'#000','stroke-width':2.6},g);
      el('circle',{cx:0,cy:-22,r:2.2,fill:'#000'},g);
    }
    var CLOUD='M -70 24 C -72 8 -58 -2 -44 2 C -40 -14 -18 -18 -6 -8 C 2 -20 26 -20 36 -6 C 50 -16 68 -8 66 6 C 80 8 84 18 74 24 Z';
    function cloud(parent,x,y,s,flip){
      el('path',{d:CLOUD,fill:'#FFFFFF',stroke:'#000','stroke-width':3,'stroke-linejoin':'round',
        transform:'translate('+x+' '+y+') scale('+(flip?-s:s)+' '+s+')'},parent);
    }
    function bird(parent,x,y,s){
      el('path',{d:'M0 0 C 5 -7 11 -7 14 -1 C 17 -7 23 -7 27 0',fill:'none',stroke:'#000','stroke-width':3,
        'stroke-linecap':'round',transform:'translate('+x+' '+y+') scale('+s+')'},parent);
    }

    /* ================= SCENE ================= */
    var scene=el('g',{});

    /* --- soil band (underground) --- */
    el('rect',{x:130,y:858,width:1340,height:330,rx:24,fill:'url(#pSoil)'},scene);
    el('ellipse',{cx:800,cy:849,rx:320,ry:14,fill:'#EFE5CF'},scene);

    /* The supplied tree silhouette supplies the branches, trunk, and roots. */
    var woodG=el('g',{filter:'url(#fWoodOutline)'},scene);
    el('path',{
      d:TREE_SILHOUETTE_PATH,
      fill:'#856d5b','fill-rule':'evenodd',
      transform:'translate(236.45 160) scale(2.85 2)',
      'shape-rendering':'geometricPrecision'
    },woodG);

    /* --- ground line --- */
    el('path',{d:'M240 846 C 400 840 560 850 720 845 C 860 841 1000 841 1120 847 C 1220 850 1300 843 1360 846',
      fill:'none',stroke:'#000','stroke-width':4,'stroke-linecap':'round'},scene);

    scene.appendChild(woodG);

    /* --- stones, grass, flowers --- */
    el('ellipse',{cx:585,cy:856,rx:24,ry:10,fill:'#DDD3BF',stroke:'#000','stroke-width':2.4},scene);
    el('ellipse',{cx:1040,cy:858,rx:18,ry:8,fill:'#D9CDBC',stroke:'#000','stroke-width':2.4},scene);
    [300,420,520,612,698,905,1000,1115,1235,1315].forEach(function(x,i){grass(scene,x,849,(i%3===0?1.15:0.95));});
    flower(scene,350,849,F_FRONT);
    flower(scene,1272,849,'#FB7185');

    /* --- foliage (organic, layered, roughened) --- */
    var fol=el('g',{filter:'url(#fRough)'},scene);
    var clusters=[
      [800,165,190,115, true],
      [615,213,155,105, false],
      [985,218,155,105, false],
      [470,312,130,95,  false],
      [1130,312,130,95, false],
      [795,295,175,125, true],
      [535,402,118,80,  false],
      [1060,402,118,80, false],
      [800,387,130,60,  true],
      [395,377,95,72,   false],
      [1215,382,95,72,  false],
      [700,112,110,70,  false],
      [905,112,110,70,  false]
    ];
    clusters.forEach(function(c,i){
      var r=P(907+i*131);
      blob(fol,c[0]+10,c[1]+12,c[2]*0.97,c[3]*0.97,r,F_DEEP2,3);
      blob(fol,c[0]+4,c[1]+6,c[2]*0.99,c[3]*0.99,r,F_DEEP,3);
      blob(fol,c[0],c[1],c[2],c[3],r,F_FRONT,3);
      if(c[4]){
        blob(fol,c[0]-c[2]*.3,c[1]-c[3]*.38,c[2]*.42,c[3]*.4,r,F_HI,2.4);
        blob(fol,c[0]+c[2]*.28,c[1]-c[3]*.3,c[2]*.3,c[3]*.28,r,F_HI,2.4);
      }
    });
    /* tufts on the twigs that poke above the crown */
    tuft(fol,600,52,P(41));
    tuft(fol,772,50,P(43));
    tuft(fol,1012,72,P(47));
    /* scattered leaves along the silhouette */
    clusters.forEach(function(c,i){
      var r=P(2200+i*57);
      for(var k=0;k<3;k++){
        var a=r()*6.283;
        var rad=0.98+r()*0.3;
        var x=c[0]+Math.cos(a)*c[2]*rad;
        var y=c[1]+Math.sin(a)*c[3]*rad;
        leaf(fol,x,y,0.8+r()*0.5,(a*57.3)+r()*60-30,[F_MID,F_FRONT,F_DEEP][k%3]);
      }
    });
    /* a few leaves drifting down */
    leaf(fol,300,565,1.5,40,F_MID);
    leaf(fol,1290,600,1.4,-35,F_FRONT);
    leaf(fol,525,560,1.2,-15,F_DEEP);

    /* --- clouds + birds --- */
    cloud(scene,180,105,1.05,false);
    cloud(scene,1490,118,0.9,true);
    bird(scene,1210,95,1);
    bird(scene,1330,125,0.85);
  }

  window.build=build;
  build();
  if(document.fonts && document.fonts.ready){document.fonts.ready.then(function(){build();});}
}
