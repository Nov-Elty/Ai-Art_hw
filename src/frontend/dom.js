export function el(tag, className='', text='') {
  const node=document.createElement(tag);
  if(className)node.className=className;
  if(text)node.textContent=text;
  return node;
}
export const button=(label,cls='',handler)=>{
  const b=el('button',cls,label);b.type='button';
  if(handler)b.addEventListener('click',handler);
  return b;
};
export const $=id=>document.getElementById(id);

export function formField(label,input) {
  const field=el('label','field');field.append(el('span','',label),input);return field;
}
