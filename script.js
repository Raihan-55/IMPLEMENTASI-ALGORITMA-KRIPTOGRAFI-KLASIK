// --- UI Logic ---
const META = {
    vigenere: { title:'Vigenère Cipher',  sub:'Enkripsi polialfabetik dengan kunci kata yang berulang' },
    affine:   { title:'Affine Cipher',    sub:'Substitusi monoalfabetik dengan fungsi linear afin' },
    playfair: { title:'Playfair Cipher',  sub:'Enkripsi digraf menggunakan matriks 5×5' },
    hill:     { title:'Hill Cipher',      sub:'Enkripsi berbasis perkalian matriks mod 26' },
    enigma:   { title:'Enigma Cipher',    sub:'Simulasi mesin Enigma — 3 rotor, reflektor, plugboard' },
};

function showPanel(name, btn) {
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-link').forEach(l => {
        l.classList.remove('bg-gray-900','text-white');
        l.classList.add('text-gray-500','text-gray-600');
    });
    document.getElementById('panel-' + name).classList.add('active');
    btn.classList.add('bg-gray-900','text-white');
    btn.classList.remove('text-gray-500','text-gray-600');
    document.getElementById('pageTitle').textContent    = META[name].title;
    document.getElementById('pageSubtitle').textContent = META[name].sub;
}

function toggleMobileMenu() {
    const m = document.getElementById('mobileMenu');
    m.classList.toggle('hidden');
}

function setOutput(prefix, text) {
    document.getElementById(prefix+'-output').textContent = text;
    const box = document.getElementById(prefix+'-output-box');
    if (text && text !== '—') {
        box.classList.add('border-green-400','bg-green-50');
        box.classList.remove('border-gray-200','bg-gray-50');
    } else {
        box.classList.remove('border-green-400','bg-green-50');
        box.classList.add('border-gray-200','bg-gray-50');
    }
    const err = document.getElementById(prefix+'-error');
    if (err) err.textContent = '';
}

function showError(prefix, msg) {
    const err = document.getElementById(prefix+'-error');
    if (err) err.textContent = msg;
}

function clearPanel(prefix) {
    ['input','key'].forEach(s => { const el=document.getElementById(prefix+'-'+s); if(el) el.value=''; });
    setOutput(prefix,'—');
    if (prefix==='en') {
        ['en-pos1','en-pos2','en-pos3'].forEach(id=>document.getElementById(id).value='A');
        document.getElementById('en-plug').value='';
        document.getElementById('en-input').value='';
        ['rd-1','rd-2','rd-3'].forEach(id=>document.getElementById(id).textContent='A');
    }
    if (prefix==='hill') { document.getElementById('hill-input').value=''; buildHillMatrix(); }
    if (prefix==='aff') document.getElementById('aff-input').value='';
    if (prefix==='play') {
        document.getElementById('play-input').value='';
        document.getElementById('play-key').value='';
        document.getElementById('play-matrix').textContent='Masukkan kunci untuk melihat matriks';
    }
}

function copyOutput(id) {
    const text = document.getElementById(id).textContent;
    if (text && text!=='—') navigator.clipboard.writeText(text).then(()=>{
        const btn=event.target; btn.textContent='Tersalin!';
        setTimeout(()=>btn.textContent='Salin',1500);
    });
}

function mod(n,m){return((n%m)+m)%m;}

// --- Cipher Logic ---
// Vigenère
function vigenereProcess(mode){
    const text=document.getElementById('vig-input').value.toUpperCase();
    const key=document.getElementById('vig-key').value.toUpperCase();
    if(!text)return showError('vig','⚠ Masukkan teks input!');
    if(!key||!/^[A-Z]+$/.test(key))return showError('vig','⚠ Masukkan kunci yang valid (hanya huruf)!');
    document.getElementById('vig-error').textContent='';
    let result='',ki=0;
    for(let i=0;i<text.length;i++){
        const c=text.charCodeAt(i);
        if(c>=65&&c<=90){const k=key.charCodeAt(ki%key.length)-65;result+=mode==='encrypt'?String.fromCharCode(mod(c-65+k,26)+65):String.fromCharCode(mod(c-65-k,26)+65);ki++;}
        else result+=text[i];
    }
    setOutput('vig',result);
}

// Affine
function modInverse(a,m){for(let x=1;x<m;x++)if((a*x)%m===1)return x;return -1;}
function affineProcess(mode){
    const text=document.getElementById('aff-input').value.toUpperCase();
    const a=parseInt(document.getElementById('aff-a').value);
    const b=parseInt(document.getElementById('aff-b').value);
    if(!text)return showError('aff','⚠ Masukkan teks input!');
    if(isNaN(b)||b<0||b>25)return showError('aff','⚠ Nilai b harus antara 0–25!');
    const aInv=modInverse(a,26);
    if(aInv===-1)return showError('aff','⚠ Nilai a tidak memiliki invers mod 26!');
    document.getElementById('aff-error').textContent='';
    let result='';
    for(let i=0;i<text.length;i++){
        const c=text.charCodeAt(i);
        if(c>=65&&c<=90){const p=c-65;result+=mode==='encrypt'?String.fromCharCode(mod(a*p+b,26)+65):String.fromCharCode(mod(aInv*(p-b),26)+65);}
        else result+=text[i];
    }
    setOutput('aff',result);
}

// Playfair
function buildPlayfairMatrix(key){
    const alpha='ABCDEFGHIJKLMNOPQRSTUVWXYZ'.replace('J','');
    key=key.toUpperCase().replace(/J/g,'I').replace(/[^A-Z]/g,'');
    let used='';for(const c of key+alpha)if(!used.includes(c))used+=c;return used;
}
function playfairProcess(mode){
    const raw=document.getElementById('play-input').value.toUpperCase().replace(/J/g,'I').replace(/[^A-Z]/g,'');
    const key=document.getElementById('play-key').value;
    if(!raw)return showError('play','⚠ Masukkan teks input!');
    if(!key)return showError('play','⚠ Masukkan kunci!');
    document.getElementById('play-error').textContent='';
    const matrix=buildPlayfairMatrix(key);
    let d='';for(let r=0;r<5;r++)d+=matrix.slice(r*5,r*5+5).split('').join(' ')+'\n';
    document.getElementById('play-matrix').textContent=d;
    function pos(c){const i=matrix.indexOf(c);return[Math.floor(i/5),i%5];}
    let text=raw,pairs=[],i=0;
    while(i<text.length){let a=text[i],b=text[i+1]||'X';if(a===b){b='X';i++;}else{i+=2;}pairs.push([a,b]);}
    const dir=mode==='encrypt'?1:-1;let result='';
    for(const[a,b]of pairs){
        const[r1,c1]=pos(a),[r2,c2]=pos(b);
        if(r1===r2){result+=matrix[r1*5+mod(c1+dir,5)];result+=matrix[r2*5+mod(c2+dir,5)];}
        else if(c1===c2){result+=matrix[mod(r1+dir,5)*5+c1];result+=matrix[mod(r2+dir,5)*5+c2];}
        else{result+=matrix[r1*5+c2];result+=matrix[r2*5+c1];}
    }
    setOutput('play',result);
}
document.addEventListener('DOMContentLoaded',function(){
    document.getElementById('play-key').addEventListener('input',function(){
        if(this.value){const m=buildPlayfairMatrix(this.value);let d='';for(let r=0;r<5;r++)d+=m.slice(r*5,r*5+5).split('').join(' ')+'\n';document.getElementById('play-matrix').textContent=d;}
    });
    buildHillMatrix();
});

// Hill
function buildHillMatrix(){
    const size=parseInt(document.getElementById('hill-size').value);
    const container=document.getElementById('hill-matrix-input');
    container.innerHTML='';
    const grid=document.createElement('div');
    grid.className='matrix-grid';
    grid.style.gridTemplateColumns=`repeat(${size},52px)`;
    const def=size===2?[[3,3],[2,5]]:[[6,24,1],[13,16,10],[20,17,15]];
    for(let r=0;r<size;r++)for(let c=0;c<size;c++){
        const inp=document.createElement('input');
        inp.type='number';inp.id=`hill-m-${r}-${c}`;inp.value=def[r][c];inp.min=0;inp.max=25;
        inp.className='bg-gray-50 border border-gray-200 rounded-lg py-2 text-sm text-center mono outline-none focus:border-gray-900 transition';
        grid.appendChild(inp);
    }
    container.appendChild(grid);
}
function getHillMatrix(){
    const size=parseInt(document.getElementById('hill-size').value);
    const m=[];for(let r=0;r<size;r++){m.push([]);for(let c=0;c<size;c++)m[r].push(parseInt(document.getElementById(`hill-m-${r}-${c}`).value)||0);}return m;
}
function matDet2(m){return m[0][0]*m[1][1]-m[0][1]*m[1][0];}
function matInv2(m){const det=mod(matDet2(m),26),di=modInverse(det,26);if(di===-1)return null;return[[mod(di*m[1][1],26),mod(-di*m[0][1],26)],[mod(-di*m[1][0],26),mod(di*m[0][0],26)]];}
function matDet3(m){return m[0][0]*(m[1][1]*m[2][2]-m[1][2]*m[2][1])-m[0][1]*(m[1][0]*m[2][2]-m[1][2]*m[2][0])+m[0][2]*(m[1][0]*m[2][1]-m[1][1]*m[2][0]);}
function matInv3(m){
    const det=mod(matDet3(m),26),di=modInverse(det,26);if(di===-1)return null;
    const adj=[[m[1][1]*m[2][2]-m[1][2]*m[2][1],-(m[0][1]*m[2][2]-m[0][2]*m[2][1]),m[0][1]*m[1][2]-m[0][2]*m[1][1]],[-(m[1][0]*m[2][2]-m[1][2]*m[2][0]),m[0][0]*m[2][2]-m[0][2]*m[2][0],-(m[0][0]*m[1][2]-m[0][2]*m[1][0])],[m[1][0]*m[2][1]-m[1][1]*m[2][0],-(m[0][0]*m[2][1]-m[0][1]*m[2][0]),m[0][0]*m[1][1]-m[0][1]*m[1][0]]];
    return adj.map(row=>row.map(v=>mod(di*v,26)));
}
function hillProcess(mode){
    const raw=document.getElementById('hill-input').value.toUpperCase().replace(/[^A-Z]/g,'');
    if(!raw)return showError('hill','⚠ Masukkan teks input!');
    document.getElementById('hill-error').textContent='';
    const key=getHillMatrix(),n=key.length;let K=key;
    if(mode==='decrypt'){K=n===2?matInv2(key):matInv3(key);if(!K)return showError('hill','⚠ Matriks tidak invertible mod 26! Coba nilai lain.');}
    let text=raw;while(text.length%n!==0)text+='X';
    let result='';
    for(let i=0;i<text.length;i+=n){
        const block=text.slice(i,i+n).split('').map(c=>c.charCodeAt(0)-65);
        for(let r=0;r<n;r++){let val=0;for(let c=0;c<n;c++)val+=K[r][c]*block[c];result+=String.fromCharCode(mod(val,26)+65);}
    }
    setOutput('hill',result);
}

// Enigma
const ENIGMA={
    rotors:[{wiring:'EKMFLGDQVZNTOWYHXUSPAIBRCJ',notch:'Q'},{wiring:'AJDKSIRUXBLHWTMCQGZNPYFVOE',notch:'E'},{wiring:'BDFHJLCPRTXVZNYEIWGAKMUSQO',notch:'V'},{wiring:'ESOVPZJAYQUIRHXLNFTGKDCMWB',notch:'J'},{wiring:'VZBRGITYUPSDNHLXAWMJQOFECK',notch:'Z'}],
    reflectors:['YRUHQSLDPXNGOKMIEBFZCWVJAT','FVPJIAOYEDRZXWGCTKUQSBNMHL']
};
function enigmaProcess(){
    const text=document.getElementById('en-input').value.toUpperCase().replace(/[^A-Z]/g,'');
    if(!text)return showError('en','⚠ Masukkan teks input (hanya huruf A-Z)!');
    document.getElementById('en-error').textContent='';
    const r1idx=parseInt(document.getElementById('en-r1').value),r2idx=parseInt(document.getElementById('en-r2').value),r3idx=parseInt(document.getElementById('en-r3').value),refIdx=parseInt(document.getElementById('en-ref').value);
    const pos1=(document.getElementById('en-pos1').value||'A').charCodeAt(0)-65,pos2=(document.getElementById('en-pos2').value||'A').charCodeAt(0)-65,pos3=(document.getElementById('en-pos3').value||'A').charCodeAt(0)-65;
    const plugStr=document.getElementById('en-plug').value.toUpperCase();
    const plugboard={};for(let i=0;i<26;i++)plugboard[String.fromCharCode(65+i)]=String.fromCharCode(65+i);
    plugStr.split(' ').filter(p=>p.length===2).forEach(p=>{plugboard[p[0]]=p[1];plugboard[p[1]]=p[0];});
    let rpos=[pos1,pos2,pos3];
    function encryptChar(c){
        const r=ENIGMA.rotors,n2=r[r2idx].notch.charCodeAt(0)-65,n3=r[r3idx].notch.charCodeAt(0)-65;
        if(rpos[1]===n2){rpos[0]=(rpos[0]+1)%26;rpos[1]=(rpos[1]+1)%26;}else if(rpos[2]===n3){rpos[1]=(rpos[1]+1)%26;}
        rpos[2]=(rpos[2]+1)%26;
        let x=plugboard[c].charCodeAt(0)-65;
        for(let i=2;i>=0;i--){const ri=[r1idx,r2idx,r3idx][i];x=mod(ENIGMA.rotors[ri].wiring.charCodeAt(mod(x+rpos[i],26))-65-rpos[i],26);}
        x=ENIGMA.reflectors[refIdx].charCodeAt(x)-65;
        for(let i=0;i<3;i++){const ri=[r1idx,r2idx,r3idx][i];x=mod(ENIGMA.rotors[ri].wiring.indexOf(String.fromCharCode(65+mod(x+rpos[i],26)))-rpos[i],26);}
        return plugboard[String.fromCharCode(65+x)];
    }
    let result='';for(const c of text)result+=encryptChar(c);
    document.getElementById('rd-1').textContent=String.fromCharCode(65+rpos[0]);
    document.getElementById('rd-2').textContent=String.fromCharCode(65+rpos[1]);
    document.getElementById('rd-3').textContent=String.fromCharCode(65+rpos[2]);
    setOutput('en',result.match(/.{1,5}/g).join(' '));
}
