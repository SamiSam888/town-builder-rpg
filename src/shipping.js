import { titleElement } from './title.js';

export class Shipping {
  createShippingBox(){
    const x=48*32+128,y=30*32+78;
    const g=this.add.graphics().setPosition(x,y).setDepth(y+10);
    g.fillStyle(0x513822).fillRect(-21,-17,42,34);
    g.fillStyle(0xa87843).fillRect(-18,-12,36,26);
    g.fillStyle(0x704b2e).fillRect(-18,-12,36,4).fillRect(-18,0,36,3);
    g.fillStyle(0xd2a66b).fillRect(-23,-20,46,9);
    g.fillStyle(0x38291e).fillRect(-12,-17,24,4);
    g.fillStyle(0xe4bd65).fillRect(-4,3,8,7);
    const obstacle=this.add.zone(x,y+4,40,25);this.solidGroup.add(obstacle);obstacle.body.updateFromGameObject();
    this.doorTargets.push({x,y,label:'SELL BOX',shipping:true});
    const panel=document.createElement('div');panel.dataset.shippingDrop='true';panel.style.cssText='display:none;margin-top:10px;padding:8px;border:2px dashed #806749;background:#b4a182;text-align:center;font-size:10px;';
    const title=document.createElement('div');title.textContent='SHIPPING BOX · DROP ITEMS HERE';
    this.shippingInfo=document.createElement('div');this.shippingInfo.style.margin='6px 0';
    const close=document.createElement('button');close.textContent='Close shipping';close.style.cssText='padding:5px;background:#f0dfb6;border:2px solid #806749;';
    close.onclick=()=>this.closeShipping();
    panel.append(title,this.shippingInfo,close);this.inventoryPanel.append(panel);this.shippingPanel=panel;
    this.input.keyboard.on('keydown-ESC',()=>this.closeShipping());
  }
  closeShipping(){
    this.shippingPanel.style.display='none';this.inventoryPanel.style.display='none';
  }
  shipInventoryItem(id,single=false){
    const item=this.saleFor(id);if(!item){this.shippingInfo.textContent='Tools cannot be shipped.';return;}
    const qty=single?Math.min(1,this.bag[item.key]||0):this.bag[item.key]||0;
    if(qty<=0)return;
    this.playEffect('coin');this.bag[item.key]-=qty;this.shipped[item.key]=(this.shipped[item.key]||0)+qty;
    this.saveFarm();this.refreshFarmUI();this.renderShipping();
  }
  reclaimShipment(key,single){
    const available=this.shipped[key]||0;
    if(available<=0||this.pendingReport||this.sleeping)return;
    const count=single?1:available;
    this.playEffect('click');this.shipped[key]-=count;
    this.bag[key]=(this.bag[key]||0)+count;
    this.saveFarm();this.refreshFarmUI();this.renderShipping();
  }
  renderShipping(){
    this.shippingInfo.replaceChildren();let total=0;
    for(const item of Object.values(this.sellItems)){
      const qty=this.shipped[item.key]||0;if(!qty)continue;total+=qty*item.price;
      const row=document.createElement('div');row.textContent=item.name+' x'+qty+' · '+qty*item.price+' G';for(const single of [true,false]){
        if(!single&&qty===1)continue;
        const button=document.createElement('button');
        button.textContent=single?'Take 1':'Take all';
        button.style.cssText='margin-left:4px;background:#f0dfb6;border:1px solid #806749;cursor:pointer;font:inherit';
        button.onclick=()=>this.reclaimShipment(item.key,single);
        row.append(button);
      }
      this.shippingInfo.append(row);
    }
    const summary=document.createElement('div');summary.textContent='Tomorrow: '+total+' G · Shift-drag for one';this.shippingInfo.append(summary);
  }
  createEarningsReport(){
    const panel=document.createElement('div');panel.style.cssText='display:none;position:absolute;inset:0;z-index:30;background:#171b19e8;align-items:center;justify-content:center;';
    const card=document.createElement('div');card.style.cssText='background:#c8b99d;color:#382e24;border:4px solid #554735;padding:16px;width:min(390px,90%);max-height:90%;overflow:auto;text-align:center;';
    const title=document.createElement('h3');title.textContent='SHIPPING REPORT';title.style.margin='0 0 12px';
    this.reportBody=document.createElement('div');
    const close=document.createElement('button');close.textContent='Start new day';close.style.cssText='margin-top:14px;padding:8px;width:100%;background:#f0dfb6;border:2px solid #806749;cursor:pointer;';
    close.onclick=()=>{this.pendingReport=null;panel.style.display='none';this.saveFarm();};
    card.append(title,this.reportBody,close);panel.append(card);document.getElementById('game').append(panel);this.reportPanel=panel;
  }
  showEarningsReport(){
    if(!this.pendingReport||!this.reportPanel)return;
    const report=this.pendingReport;this.reportBody.replaceChildren();
    const day=document.createElement('p');day.textContent='Day '+report.day+' earnings';this.reportBody.append(day);
    for(const item of report.items){
      const row=document.createElement('div');row.style.cssText='display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid #806749;font-size:11px;';
      const img=document.createElement('img');img.src=this.itemIcons[item.id];img.style.cssText='width:32px;height:32px;image-rendering:pixelated;object-fit:contain;';
      const name=document.createElement('span');name.textContent=item.name+' x'+item.qty;name.style.flex='1';const amount=document.createElement('span');amount.textContent=item.qty*item.price+' G';row.append(img,name,amount);this.reportBody.append(row);
    }
    if(!report.items.length){const empty=document.createElement('p');empty.textContent='No items shipped.';this.reportBody.append(empty);}
    const total=document.createElement('p');total.textContent='TOTAL: '+report.total+' G';total.style.cssText='font-weight:bold;font-size:16px;';this.reportBody.append(total);
    if(this.day===6&&this.firstChapter()==='invited')this.reportBody.prepend(titleElement('p','','A note from Mara · “Can you visit my shop? I have an idea for the farm.” Open Journal (J) for directions.'));
    this.reportPanel.style.display='flex';
  }
  openShipping(){
    this.inventoryPanel.style.display='block';this.shippingPanel.style.display='block';this.renderShipping();
  }
}
