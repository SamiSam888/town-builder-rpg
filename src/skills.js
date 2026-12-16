
export class Skills {
  gain(skill){
    const xp=this.story.xp;
    xp[skill]=(xp[skill]||0)+1;
    if(xp[skill]%5===0){
      this.floatReward(this.player.x,this.player.y,skill+' Lv '+this.level(skill));
      if(this.level(skill)===3&&!this.story.perks[skill])this.notice(skill+' path unlocked in Journal › Skills');
    }
  }
  level(skill){return 1+Math.floor((this.story.xp[skill]||0)/5);}
  perk(skill){return this.story.perks[skill]||'';}
  skillPaths(){
    return {
      Farming:[['Harvest Moon','Harvest one extra crop.'],['Seedkeeper','Harvests return an extra seed.']],
      Forestry:[['Lumberjack','Trees give two extra wood.'],['Forager','Trees may uncover seeds.']],
      Mining:[['Delver','Mine actions cost one less energy.'],['Prospector','Mine routes give one extra basic material.']],
      Fishing:[['Angler','Land one extra fish.'],['Stillwater','The catch zone is wider.']],
      Crafting:[['Careful Hands','Recipes costing five materials refund one.'],['Artisan','Placing a new decoration earns 8 G.']],
      Friendship:[['Good Neighbor','Completed requests earn 25% more gold.'],['Listener','First daily conversations restore 5 energy.']]
    };
  }
}
