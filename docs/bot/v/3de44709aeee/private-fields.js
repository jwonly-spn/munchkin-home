export function bindPrivateFields(root,onChanged){
 for(const input of root.querySelectorAll('[data-private]')){
  const wrapper=document.createElement('div');wrapper.className='private-input';input.before(wrapper);wrapper.append(input);
  const toggle=document.createElement('button');toggle.type='button';toggle.textContent='보기';toggle.setAttribute('aria-label','가려 둔 값 보기');toggle.setAttribute('aria-pressed','false');wrapper.append(toggle);
  const status=document.createElement('small');status.className='private-status';wrapper.after(status);
  let original=input.value,shown=false,composing=false;
  input.type='text';input.autocomplete='off';input.spellcheck=false;
  const update=()=>{const hidden=!shown&&document.activeElement!==input;input.style.webkitTextSecurity=hidden?'disc':'none';toggle.textContent=shown?'숨기기':'보기';toggle.setAttribute('aria-pressed',String(shown));status.textContent=input.value===original?(original?'저장된 값이 있어요':'아직 적지 않았어요'):'고치는 중 · 아래 저장을 눌러 주세요';if(input.value)status.textContent+=` · ${[...new Intl.Segmenter('ko',{granularity:'grapheme'}).segment(input.value)].length}글자`;};
  toggle.addEventListener('click',()=>{shown=!shown;update();});input.addEventListener('focus',update);input.addEventListener('blur',update);
  input.addEventListener('compositionstart',()=>{composing=true;});input.addEventListener('compositionend',()=>{composing=false;input.value=input.value.normalize('NFC');onChanged();update();});
  input.addEventListener('input',()=>{if(!composing){onChanged();update();}});
  input.addEventListener('private-saved',()=>{original=input.value;update();status.textContent='저장했어요'+(original?` · ${[...new Intl.Segmenter('ko',{granularity:'grapheme'}).segment(original)].length}글자`:' · 적은 값 없음');});update();
 }
}
