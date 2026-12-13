'use strict';
const $=id=>document.getElementById(id);let manifest=null,selected=null,objectURL=null,session=null,busy=false,result=null;
function message(s,p){$('progress').hidden=false;$('status').textContent=s;if(p!=null)$('bar').value=p;}
function fail(s){$('error').textContent=s;$('error').hidden=false;}
function resetOutput(){result=null;$('output').hidden=true;$('placeholder').hidden=false;$('state').textContent=selected?'Ready':'Awaiting image';}
function lock(v){busy=v;for(const card of document.querySelectorAll('.sample-card'))card.disabled=v;$('run').disabled=v||!selected;$('example').disabled=v;$('clear').disabled=v||!selected;$('file').disabled=v;}
async function choose(file,slide=null){if(busy && !slide)return;$('error').hidden=true;if(!file||!['image/png','image/jpeg'].includes(file.type)){fail('Choose a PNG or JPEG histology image. Whole-slide files are not supported.');return;}if(file.size>20*1024*1024){fail('This image exceeds the 20 MB limit. Choose a smaller image.');return;}
 let url=URL.createObjectURL(file);let img=new Image();img.src=url;try{await img.decode();if(img.width*img.height>30000000)throw new Error('Image exceeds 30 megapixels.');if(objectURL)URL.revokeObjectURL(objectURL);objectURL=url;selected={file,img,slide};
 if(slide) sampleDetails(slide);
 else $('sample-details').hidden=true;
 $('preview').src=url;$('preview').hidden=false;$('empty').hidden=true;$('filename').textContent=file.name;$('dimensions').textContent=`${img.width} × ${img.height}`;resetOutput();lock(false);$('progress').hidden=true;}catch(e){URL.revokeObjectURL(url);fail('Could not read this image. '+e.message);}}
$('file').addEventListener('change',e=>choose(e.target.files[0]));
for(const name of ['dragenter','dragover'])$('dropzone').addEventListener(name,e=>{e.preventDefault();if(!busy)$('dropzone').classList.add('over');});
for(const name of ['dragleave','drop'])$('dropzone').addEventListener(name,e=>{e.preventDefault();$('dropzone').classList.remove('over');});
$('dropzone').addEventListener('drop',e=>{if(!busy)choose(e.dataTransfer.files[0]);});
$('clear').onclick=()=>{if(busy)return;selected=null;$('sample-details').hidden=true;if(objectURL)URL.revokeObjectURL(objectURL);objectURL=null;$('preview').removeAttribute('src');$('preview').hidden=true;$('empty').hidden=false;$('file').value='';$('filename').textContent='No image selected';$('dimensions').textContent='—';$('error').hidden=true;$('progress').hidden=true;resetOutput();lock(false);};
let galleryLoaded = false;
function showGallery(open) {
  $('sample-gallery').hidden = !open;
  $('example').setAttribute('aria-expanded', String(open));
  if (open) $('sample-gallery').scrollIntoView({
    behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth', block:'start'
  });
}
function sampleDetails(slide) {
  const article = slide.origin === 'article';
  const box = $('sample-details');
  box.hidden = !slide;
  box.replaceChildren();
  const label = document.createElement('strong');
  label.textContent = 'Source label · ' + slide.label;
  const link = document.createElement('a');
  link.href = slide.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = article ? slide.figure + ' in original paper ↗' : 'Alexandria dataset ↗';
  const detail = document.createElement('div');
  detail.textContent = [article ? slide.site : '', slide.magnification, article ? 'Training image' : 'Dataset demonstration'].filter(Boolean).join(' · ');
  box.append(label,detail,link);
}
async function selectSample(slide) {
  if (busy) return;
  lock(true);
  $('error').hidden=true;
  try {
    const res = await fetch(slide.file);
    if (!res.ok) throw Error('Sample unavailable. Please try another slide.');
    const png = slide.file.endsWith('.png');
    const filename = slide.name.toLowerCase().replace(' ', '-') + (png ? '.png' : '.jpg');
    const file = new File([await res.blob()],filename,{type:png?'image/png':'image/jpeg'});
    await choose(file,slide);
    if (selected?.file !== file) return;
    showGallery(false);
    $('run').focus({preventScroll:true});
    $('dropzone').scrollIntoView({block:'center'});
  } catch (e) {
    fail(e.message);
  } finally {
    lock(false);
  }
}
function sampleCard(slide) {
  const card = document.createElement('button');
  card.type='button';
  card.className='sample-card';
  card.setAttribute('aria-label',[slide.name,slide.label,slide.site,slide.magnification].filter(Boolean).join(', '));
  const image = document.createElement('img');
  image.src=slide.file;
  image.alt='';
  image.loading='lazy';
  const name=document.createElement('span');
  name.className='sample-name';
  const mag=document.createElement('small');
  mag.textContent=slide.magnification;
  name.append(slide.name,mag);
  const site=document.createElement('span');
  site.className='sample-label';
  site.textContent=slide.site;
  card.append(image,name,site);
  bindButtonHover(card);
  card.addEventListener('click',()=>selectSample(slide));
  return card;
}
async function loadGallery() {
  const response=await fetch('examples.json?v=gallery2');
  if (!response.ok) throw Error('Could not load the sample list.');
  const {categories,slides}=await response.json();
  const filter=$('sample-filter');
  const groups=document.createDocumentFragment();
  const options=[new Option('All samples ('+slides.length+')','')];
  for (const [id,label] of Object.entries(categories)) {
    const items=slides.filter(s=>s.category===id);
    options.push(new Option(label+' ('+items.length+')',id));
    const group=document.createElement('section');
    group.dataset.category=id;
    const heading=document.createElement('h3');
    heading.textContent=label;
    const grid=document.createElement('div');
    grid.className='sample-grid';
    grid.append(...items.map(sampleCard));
    group.append(heading,grid);
    groups.append(group);
  }
  filter.replaceChildren(...options);
  $('sample-groups').replaceChildren(groups);
  filter.onchange=()=>{
    for (const group of $('sample-groups').children)
      group.hidden=!!filter.value && group.dataset.category!==filter.value;
  };
  galleryLoaded=true;
}
$('example').onclick=async()=>{
  if (busy) return;
  $('error').hidden=true;
  $('example').disabled=true;
  try {
    if (!galleryLoaded) await loadGallery();
    showGallery($('sample-gallery').hidden);
  } catch {
    fail('Could not load the sample slides. Please try again.');
  } finally {
    $('example').disabled=busy;
  }
};
$('close-gallery').onclick=()=>{showGallery(false);$('example').focus();};
async function sha(buffer){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer))).map(x=>x.toString(16).padStart(2,'0')).join('');}
async function load(){if(session)return session;if(!window.ort)throw Error('Inference runtime could not load. Reload this page.');ort.env.wasm.numThreads=1;ort.env.wasm.wasmPaths='./';let response=await fetch('ranking.json?v=oral-six-v2');if(!response.ok)throw Error('Model manifest unavailable.');manifest=await response.json();let parts=[],received=0;for(const c of manifest.chunks){message('Downloading trained model…',Math.round(received/manifest.size*80));const r=await fetch(c.file);if(!r.ok)throw Error('Could not download trained model.');let b=await r.arrayBuffer();if(b.byteLength!==c.size||await sha(b)!==c.sha256)throw Error('Model integrity check failed. Reload and try again.');parts.push(new Uint8Array(b));received+=b.byteLength;}let bytes=new Uint8Array(received),offset=0;for(const p of parts){bytes.set(p,offset);offset+=p.length;}if(received!==manifest.size||await sha(bytes)!==manifest.sha256)throw Error('Model integrity check failed.');message('Preparing browser inference…',85);session=await ort.InferenceSession.create(bytes,{executionProviders:['wasm'],graphOptimizationLevel:'all'});return session;}
// Match Pillow ImageOps.pad with LANCZOS. Browser-dependent canvas scaling can
// change both the class ranking and the combined non-cancer score.
function roundEven(x) {
  const n = Math.floor(x);
  return x - n === 0.5 && n % 2 === 0 ? n : Math.round(x);
}
function lanczosTaps(input, output) {
  const ratio = input / output, scale = Math.max(1, ratio);
  const sinc = x => x === 0 ? 1 : Math.sin(Math.PI*x)/(Math.PI*x);
  return Array.from({length:output},(_,i)=>{
    const mid = (i+.5)*ratio;
    const start = Math.max(0, Math.floor(mid - 3*scale + .5));
    const end = Math.min(input, Math.floor(mid + 3*scale + .5));
    const taps = new Float64Array(end-start);
    let sum = 0;
    for (let j=0;j<taps.length;j++) {
      const x = (start+j+.5-mid)/scale;
      taps[j] = Math.abs(x)<3 ? sinc(x)*sinc(x/3) : 0;
      sum += taps[j];
    }
    // Pillow uses 22 fractional bits for 8-bit colour.
    for (let j=0;j<taps.length;j++) taps[j] = Math.round(taps[j]/sum*4194304);
    return {start,taps};
  });
}
function convolveRGB(src,offset,stride,taps,dest,out) {
  let red=2097152,green=2097152,blue=2097152;
  for(let i=0;i<taps.length;i++,offset+=stride){
    const w=taps[i];
    red+=src[offset]*w;
    green+=src[offset+1]*w;
    blue+=src[offset+2]*w;
  }
  dest[out]=red>>22;
  dest[out+1]=green>>22;
  dest[out+2]=blue>>22;
}
function padRGB(pixels,width,height) {
  const side = 384, max = Math.max(width,height);
  const w=Math.max(1,roundEven(side*width/max)), h=Math.max(1,roundEven(side*height/max));
  const left=roundEven((side-w)/2), top=roundEven((side-h)/2);
  const xs=lanczosTaps(width,w), ys=lanczosTaps(height,h);
  const tmp=new Uint8ClampedArray(3*w*height);
  for (let y=0;y<height;y++) for(let x=0;x<w;x++){
    const {start,taps}=xs[x];
    convolveRGB(pixels,4*(width*y+start),4,taps,tmp,3*(w*y+x));
  }
  const dst=new Uint8ClampedArray(3*side*side).fill(255);
  for (let y=0;y<h;y++) {
    const {start,taps}=ys[y];
    for(let x=0;x<w;x++)
      convolveRGB(tmp,3*(start*w+x),3*w,taps,dst,3*((top+y)*side+left+x));
  }
  return dst;
}
function tensor(img) {
  const canvas=document.createElement('canvas');
  const width=canvas.width=img.naturalWidth, height=canvas.height=img.naturalHeight;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.fillStyle='white';
  ctx.fillRect(0,0,width,height);
  ctx.drawImage(img,0,0);
  const pixels=padRGB(ctx.getImageData(0,0,width,height).data,width,height);
  canvas.width=canvas.height=0;
  const count=384*384, a=new Float32Array(3*count);
  const mean=[.485,.456,.406],std=[.229,.224,.225];
  for(let c=0;c<3;c++) for(let i=0;i<count;i++)
    a[c*count+i]=(pixels[3*i+c]/255-mean[c])/std[c];
  return new ort.Tensor('float32',a,[1,3,384,384]);
}
$('download').onclick=()=>{if(!result)return;let u=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));let a=document.createElement('a');a.href=u;a.download='tissuvora-ranking.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};

function rankClasses(logits, classes) {
  const expected = ['OSCC', 'ACC', 'MEC', 'MM', 'NORM', 'PA'];
  if (logits.length !== expected.length || classes.length !== expected.length ||
      !expected.every((id,i) => classes[i].id === id && Number.isFinite(logits[i]))) {
    throw Error('The class list and model output do not match.');
  }
  const max = Math.max(...logits);
  const weights = Array.from(logits, x => Math.exp(x - max));
  const total = weights.reduce((a,b) => a + b, 0);
  return classes.map((label,i) => ({...label, probability: weights[i]/total}))
    .sort((a,b) => b.probability - a.probability);
}

function formatPercent(percent) {
  return percent < .1 ? '<0.1%' : percent > 99.9 ? '>99.9%' : percent.toFixed(1)+'%';
}

function renderRanking(rows, nonCancerPercent) {
  $('nonCancerPercent').textContent = formatPercent(nonCancerPercent);
  $('ranking').replaceChildren(...rows.map((item,i) => {
    const li = document.createElement('li');
    const percent = item.probability*100;
    if (!item.cancer) li.className = 'comparison';
    function add(className,text) {
      const el = document.createElement('span');
      el.className = className;
      el.textContent = text;
      li.append(el);
      return el;
    }
    add('rank-number', String(i+1).padStart(2,'0'));
    const label = add('rank-label', item.name);
    if (!item.cancer) {
      const kind = document.createElement('small');
      kind.textContent = 'Comparison class';
      label.append(kind);
    }
    add('rank-value', formatPercent(percent));
    const rail = add('rank-rail','');
    rail.setAttribute('aria-hidden','true');
    const bar = document.createElement('i');
    bar.style.width = percent+'%';
    rail.append(bar);
    return li;
  }));
}

$('run').onclick = async () => {
  if (!selected || busy) return;
  lock(true);
  $('error').hidden = true;
  resetOutput();
  $('state').textContent = 'Processing';
  try {
    const s = await load();
    message('Comparing tissue classes…',92);
    const input = tensor(selected.img);
    const start = performance.now();
    const out = await s.run({image:input});
    const ms = Math.round(performance.now()-start);
    const ranked = rankClasses(out.logits.data, manifest.classes);
    const nonCancerPercent = 100 * ranked
      .filter(item => item.id === 'NORM' || item.id === 'PA')
      .reduce((total, item) => total + item.probability, 0);
    result = {
      purpose:'Experimental research only. Uncalibrated six-class softmax. Cannot diagnose or exclude disease.',
      clinical_probability:false, model:manifest.model_id, model_sha256:manifest.sha256,
      image:selected.file.name, example:!!selected.slide,
      ...(selected.slide ? {sample_source:{label:selected.slide.label,url:selected.slide.url,
        figure:selected.slide.figure,training_image:selected.slide.origin==='article' ? true : undefined}} : {}),
      timestamp:new Date().toISOString(),
      preprocessing:'Lanczos white pad 384px, RGB ImageNet normalization, v2',
      inference_ms:ms, ranking:ranked,
      non_cancer_percent:nonCancerPercent, non_cancer_classes:['NORM','PA']
    };
    renderRanking(ranked, nonCancerPercent);
    $('elapsed').textContent = ms+' ms';
    $('placeholder').hidden = true;
    $('output').hidden = false;
    $('state').textContent = 'Complete';
    $('sampleNote').textContent = !selected.slide ? '' :
      selected.slide.origin==='article' ? 'Training example. This slide was used to fit the classifier and cannot measure accuracy on new cases.' :
      'Alexandria demonstration image. The original backbone used this dataset.';
    message('Ranking complete. Your image stayed in this browser.',100);
    const card = $('output').closest('.result');
    const header = document.querySelector('.workspace-layer header');
    card.style.scrollMarginTop = `${header.offsetHeight + 12}px`;
    card.scrollIntoView({
      block: 'start',
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
    });
  } catch(e) {
    resetOutput();
    fail(e.message || 'Analysis failed. Try a current desktop browser.');
    $('state').textContent = 'Could not complete';
  } finally {
    lock(false);
  }
};
