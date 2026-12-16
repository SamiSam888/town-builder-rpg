import Phaser from 'phaser';
const PROFILE_KEY='hearthwood-profile-v1';
const CHARACTER_PALETTES=[
  {id:'natural',name:'Natural',tint:0xffffff,color:'#d8b27b'},
  {id:'fern',name:'Fern',tint:0xb9dfba,color:'#6f9a72'},
  {id:'river',name:'River',tint:0xb9dbef,color:'#6597b5'},
  {id:'ember',name:'Ember',tint:0xf2b596,color:'#b96345'}
];
const CHARACTER_ACCESSORIES=[
  {id:'none',name:'None',mark:'·'},
  {id:'cap',name:'Work cap',mark:'▰'},
  {id:'flower',name:'Wildflower',mark:'✿'},
  {id:'bandana',name:'Bandana',mark:'◆'}
];
const DEFAULT_PROFILE={
  character:{name:'Farmer',palette:'natural',tint:0xffffff,accessory:'none'},
  settings:{masterVolume:.65,reducedMotion:false,weatherEffects:true,highContrast:false}
};
function normalizeProfile(value={}){
  const rawCharacter=value.character||{},rawSettings=value.settings||{};
  const palette=CHARACTER_PALETTES.find(option=>option.id===rawCharacter.palette)||CHARACTER_PALETTES[0];
  const accessory=CHARACTER_ACCESSORIES.some(option=>option.id===rawCharacter.accessory)?rawCharacter.accessory:'none';
  const name=String(rawCharacter.name||'Farmer').trim().slice(0,16).trim()||'Farmer';
  return {
    character:{name,palette:palette.id,tint:palette.tint,accessory},
    settings:{
      masterVolume:Phaser.Math.Clamp(Number(rawSettings.masterVolume??DEFAULT_PROFILE.settings.masterVolume),0,1),
      reducedMotion:!!rawSettings.reducedMotion,
      weatherEffects:rawSettings.weatherEffects!==false,
      highContrast:!!rawSettings.highContrast
    }
  };
}
function readStoredJson(key){
  try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}
}
function loadTitleProfile(){
  const profile=readStoredJson(PROFILE_KEY)||{};
  const farm=readStoredJson('hearthwood-farm-v1')||{};
  return normalizeProfile({
    character:farm.character||profile.character,
    settings:{...(farm.settings||{}),...(profile.settings||{})}
  });
}
function saveTitleProfile(profile){
  localStorage.setItem(PROFILE_KEY,JSON.stringify(normalizeProfile(profile)));
}
function applyPageSettings(settings){
  if(typeof document==='undefined')return;
  document.body.classList.toggle('high-contrast',!!settings.highContrast);
  document.body.classList.toggle('reduced-motion',!!settings.reducedMotion);
}
function titleElement(tag,className,text=''){
  const element=document.createElement(tag);
  if(className)element.className=className;
  if(text)element.textContent=text;
  return element;
}
function showTitleScreen(){
  document.getElementById('boot-status')?.remove();
  document.body.classList.add('title-open');
  const host=document.getElementById('game');
  host.replaceChildren();
  const overlay=titleElement('section','title-screen');
  overlay.setAttribute('aria-label','Hearthwood title screen');
  host.append(overlay);
  let profile=loadTitleProfile();
  applyPageSettings(profile.settings);
  const hasSave=()=>!!readStoredJson('hearthwood-farm-v1');
  const action=(label,handler,kind='')=>{
    const button=titleElement('button','title-action '+kind,label);
    button.type='button';button.onclick=handler;return button;
  };
  const shell=(eyebrow,title,description)=>{
    overlay.replaceChildren();
    const card=titleElement('div','title-card');
    card.append(titleElement('div','title-eyebrow',eyebrow),titleElement('h1','title-logo',title),titleElement('p','title-description',description));
    overlay.append(card);return card;
  };
  return new Promise(resolve=>{
    const launch=mode=>{
      profile=normalizeProfile(profile);saveTitleProfile(profile);applyPageSettings(profile.settings);
      if(mode==='new')localStorage.removeItem('hearthwood-farm-v1');
      document.body.classList.remove('title-open');overlay.remove();
      resolve({mode,profile});
    };
    const home=()=>{
      const card=shell('THE LANTERN ROAD','HEARTHWOOD','Restore a quiet riverside town, grow a living farm, and uncover what the flood left behind.');
      const menu=titleElement('div','title-menu');
      menu.append(
        action('Continue',()=>launch('continue'),'primary'),
        action('New Game',creator),
        action('Settings',settings)
      );
      const continueButton=menu.firstElementChild;
      continueButton.disabled=!hasSave();
      if(!hasSave())continueButton.title='No saved farm yet';
      card.append(menu,titleElement('p','title-hint',hasSave()?'A farm save was found. Continue or begin again.':'Create your first farmer to begin.'));
    };
    const creator=()=>{
      const card=shell('NEW BEGINNING','CREATE YOUR FARMER','Choose a name and look. You can see these details in the world and throughout the journal.');
      const form=titleElement('div','creator-layout');
      const preview=titleElement('div','character-preview');
      const drawPreview=()=>{
        const palette=CHARACTER_PALETTES.find(option=>option.id===profile.character.palette)||CHARACTER_PALETTES[0];
        preview.style.setProperty('--farmer-color',palette.color);
        preview.replaceChildren(titleElement('span','preview-accessory',CHARACTER_ACCESSORIES.find(option=>option.id===profile.character.accessory)?.mark||''),titleElement('span','preview-head'),titleElement('span','preview-body'),titleElement('strong','preview-name',profile.character.name||'Farmer'));
      };
      const controls=titleElement('div','creator-controls');
      const nameLabel=titleElement('label','title-field','Name');
      const nameInput=titleElement('input','title-input');
      nameInput.maxLength=16;nameInput.value=profile.character.name;nameInput.autocomplete='off';
      nameInput.oninput=()=>{profile.character.name=nameInput.value.slice(0,16);drawPreview();};
      nameLabel.append(nameInput,titleElement('small','field-help','1–16 characters'));
      const picker=(label,options,key)=>{
        const wrap=titleElement('fieldset','choice-field');wrap.append(titleElement('legend','',label));
        const row=titleElement('div','choice-row');
        for(const option of options){
          const button=action(option.name,()=>{
            profile.character[key]=option.id;
            if(key==='palette')profile.character.tint=option.tint;
            pickerButtons.forEach(item=>item.classList.toggle('selected',item.dataset.value===option.id));
            drawPreview();
          },'choice');
          button.dataset.value=option.id;
          button.classList.toggle('selected',profile.character[key]===option.id);
          row.append(button);
        }
        const pickerButtons=[...row.children];wrap.append(row);return wrap;
      };
      controls.append(nameLabel,picker('Palette',CHARACTER_PALETTES,'palette'),picker('Accessory',CHARACTER_ACCESSORIES,'accessory'));
      form.append(preview,controls);card.append(form);
      if(hasSave())card.append(titleElement('p','new-game-warning','Starting will replace the current farm save. Your settings remain.'));
      const buttons=titleElement('div','title-menu horizontal');
      buttons.append(action('Back',home),action(hasSave()?'Replace Save & Begin':'Begin',()=>{
        profile.character.name=nameInput.value.trim().slice(0,16);
        if(!profile.character.name){nameInput.setCustomValidity('Enter a name.');nameInput.reportValidity();return;}
        launch('new');
      },'primary'));
      card.append(buttons);drawPreview();nameInput.focus();
    };
    const settings=()=>{
      const card=shell('OPTIONS','SETTINGS','Changes are saved for both new and existing farms.');
      const panel=titleElement('div','settings-panel');
      const volume=titleElement('label','setting-row');
      volume.append(titleElement('span','','Volume '+Math.round(profile.settings.masterVolume*100)+'%'));
      const slider=titleElement('input','title-slider');slider.type='range';slider.min='0';slider.max='1';slider.step='.05';slider.value=profile.settings.masterVolume;
      slider.oninput=()=>{profile.settings.masterVolume=Number(slider.value);volume.firstElementChild.textContent='Volume '+Math.round(profile.settings.masterVolume*100)+'%';};
      volume.append(slider);panel.append(volume);
      for(const [key,label,help] of [
        ['reducedMotion','Reduced motion','Less vegetation movement and fewer weather particles.'],
        ['weatherEffects','Weather particles','Show rain, snow, leaves, and wind.'],
        ['highContrast','High contrast','Increase interface and focus contrast.']
      ]){
        const row=titleElement('label','setting-row check-row');
        const input=titleElement('input','');input.type='checkbox';input.checked=profile.settings[key];
        input.onchange=()=>{profile.settings[key]=input.checked;applyPageSettings(profile.settings);};
        const copy=titleElement('span','setting-copy');copy.append(titleElement('strong','',label),titleElement('small','',help));
        row.append(input,copy);panel.append(row);
      }
      card.append(panel);
      const buttons=titleElement('div','title-menu horizontal');
      buttons.append(action('Back',home),action('Save Settings',()=>{profile=normalizeProfile(profile);saveTitleProfile(profile);applyPageSettings(profile.settings);home();},'primary'));
      card.append(buttons);
    };
    home();
  });
}

export { normalizeProfile, loadTitleProfile, saveTitleProfile, applyPageSettings, titleElement, showTitleScreen };
