import Phaser from 'phaser';
import './style.css';
import { WorldScene } from './scene.js';
import { loadTitleProfile, showTitleScreen } from './title.js';

const config = {
  type: Phaser.AUTO,
  parent: 'game',
  width: 960,
  height: 540,
  backgroundColor: '#526d48',
  pixelArt: true,
  antialias: false,
  physics: { default: 'arcade', arcade: { debug: false, gravity: { x: 0, y: 0 } } },
  scene: [WorldScene],
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }
};

// Startup diagnostics: show runtime errors in the page instead of leaving a blank green canvas.
function showStartupError(title, detail) {
  let panel = document.getElementById('startup-error');
  if (!panel) {
    panel = document.createElement('pre');
    panel.id = 'startup-error';
    panel.style.cssText = 'position:relative;z-index:20;white-space:pre-wrap;overflow-wrap:anywhere;margin:12px;padding:14px;background:#321f1c;color:#ffe4d6;border:1px solid #b96b52;border-radius:8px;font:12px/1.5 Silkscreen, monospace;max-height:260px;overflow:auto;';
    document.querySelector('#game-shell')?.appendChild(panel);
  }
  panel.textContent = title + '\\n' + String(detail || 'No additional details');
}

window.addEventListener('error', (event) => {
  showStartupError('HEARTHWOOD RUNTIME ERROR', event.error?.stack || event.message);
});
window.addEventListener('unhandledrejection', (event) => {
  showStartupError('HEARTHWOOD STARTUP ERROR', event.reason?.stack || event.reason);
});

async function bootGame(launch){
try {
  window.hearthwoodLaunch=launch;
  const subtitle=document.querySelector('.brand-subtitle');
  if(subtitle)subtitle.textContent='Welcome, '+launch.profile.character.name;
  await Promise.race([document.fonts.load('16px "Silkscreen"').catch(()=>{}),new Promise(resolve=>setTimeout(resolve,1800))]);
  const game = new Phaser.Game(config);
  game.events.once('ready', () => {
    document.getElementById('boot-status')?.remove();
  });
} catch (error) {
  showStartupError('HEARTHWOOD COULD NOT START', error.stack || error);
}

}
if(new URLSearchParams(location.search).has('landscape'))bootGame({mode:'landscape',profile:loadTitleProfile()});
else showTitleScreen().then(bootGame).catch(error=>showStartupError('HEARTHWOOD COULD NOT START',error.stack||error));

