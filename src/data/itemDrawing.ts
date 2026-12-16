// Original linework at a common 64-unit scale, shared by the belt and full inspection.
const inventory = new Map<string,string>();
export function itemDrawing(id:string) {
  const cached=inventory.get(id);
  if(cached)return cached;
  const gold='#efcb84',red='#b93d2d',jade='#88b5a0',ink='#38231c',paper='#e7cea0';
  const path=(d:string,fill='none',stroke=gold,width=2)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>';
  const disk=(x:number,y:number,r:number,fill='none',stroke=gold)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="2"/>';
  const brass='url(#b)',fire='url(#f)';
  const flame=path('M31 25C20 21 32 13 30 5Q48 22 31 25Z',fire,'#ffda91');
  const loop=disk(32,14,8)+path('M26 8Q29 3 37 7', 'none',paper);
  const bell=loop+path('M15 45Q21 39 21 29C21 15 43 15 43 29Q43 39 49 45Z',brass)+disk(32,50,4,brass)+path('M18 40H46M24 26Q32 22 40 26M32 30L35 34L32 38L29 34Z',red,ink);
  const lamp=loop+path('M20 20H44L41 26L46 47L40 54H24L18 47L23 26Z',brass)+path('M25 27H39L41 45H23Z',fire,ink)+path('M30 40L32 31L34 40Z',paper,paper)+path('M16 47H48M23 51H41M18 22H46');
  const key=disk(32,17,12,brass)+disk(32,17,6,ink)+path('M29 29V55H44V50H38V46H43V41H36V29Z',brass);
  const bowl=path('M8 28Q9 48 26 49L24 54H40L38 49Q55 47 56 28Z',paper)+path('M8 28C8 18 56 18 56 28C56 36 8 36 8 28Z','#724323')+path('M14 36Q32 53 50 36M19 39Q30 31 32 45Q34 31 45 39','none','#475d6d')+path('M25 17Q16 12 26 6M36 18Q45 13 38 7','none',paper);
  const urn=path('M24 13H40V22C62 35 54 51 43 55H21C10 51 2 35 24 22Z',brass)+path('M23 6H41V14H23Z',red)+path('M20 17H44M15 36Q14 30 24 26');
  const sticks=path('M24 53V11M32 55V6M40 53V15','none',paper,3)+path('M24 53V42M32 55V43M40 53V42','none',red,4)+disk(24,10,2,red)+disk(32,6,2,red)+disk(40,14,2,red);
  const charm=path('M19 6H45V57L32 53L19 57Z',gold)+path('M23 11H41M24 16L32 20L40 16M23 23H41L27 36L37 39L32 46V15M25 28L41 33L38 43M25 44H29V49H25Z','none',red,2.5);
  const book=path('M13 10H48L52 15V55H16L13 50Z',paper)+path('M13 10H48V50H13Z','#39434d')+path('M20 12V49M12 19H22M12 30H22M12 41H22M35 16H42V34H35Z',gold);
  const leaf=path('M13 8H47L52 17V55L44 51L39 55H13Z',paper)+path('M47 8V17H52M19 16V39M25 16V47M32 16V29M38 16V28','none',ink,1.5);
  const robe=path('M23 8L9 16L4 36L15 40L20 29L17 55H47L44 29L49 40L60 36L55 16L41 8L32 19Z',id.includes('cloak')?red:'#455262')+path('M21 10L32 21L42 10M32 21V54M29 27H36M29 35H36M29 43H36M6 31L15 35M58 31L49 35');
  const sash=path('M11 14L52 23L45 36L14 30Z M31 34L27 56L14 49L23 32M39 35L50 51L39 55L33 35',id.includes('cinnabar')?red:'#947753')+path('M10 20L47 29M28 21L39 24L35 35L24 32Z',brass);
  const shoe=path('M14 7Q28 5 28 23L26 50Q23 58 12 55Q5 51 10 26Q5 13 14 7Z M46 7Q33 5 35 23L37 50Q40 58 51 55Q58 51 53 26Q58 13 46 7Z',id.includes('straw')?'#aa7a43':'#39434d')+path('M10 26L26 38L12 46M53 26L37 38L51 46M11 18L26 20M52 18L37 20');
  const designs:Record<string,string>={
    apothecary_broth:bowl+path('M23 26L30 22L34 27L39 24L42 29',red,red),coarse_tea:bowl+path('M24 28Q28 21 39 25Q34 31 24 28',jade,jade),
    cinnabar_talisman:charm,incense_stub:sticks,oil_lamp:lamp,old_oil_lamp:lamp,
    hemostatic:urn+disk(32,38,12,paper)+path('M32 30V46M24 38H40','none',red,5),
    realgar_wine:urn+path('M32 23L48 38L32 52L16 38Z',red)+path('M24 34L27 36M24 41L27 39M30 32H40M31 35H39V44H31Z'),
    lamp_oil:urn+path('M32 24C30 30 16 45 32 48C48 45 34 30 32 24Z',fire),
    fire_striker:path('M21 15H39V53H21Z',brass)+path('M24 24H36V47H24Z',ink)+path('M43 22L52 11M42 16L44 6M48 24H57'),
    paper_candle:flame+path('M24 25H40V51H24Z',red)+path('M24 26Q29 39 31 29Q35 32 40 26M16 52H48L44 57H20Z',brass),
    wish_ledger_page:leaf+path('M34 34H46V46H34ZM36 36L43 43M43 36L36 43','none',red),
    cracked_tablet:path('M19 48V16L32 6L45 16V48H52V56H12V48Z','#594a41')+path('M31 7L35 20L29 25L37 31L30 46M14 49H50'),
    rusty_iron_key:key,zhenxin_key:key+path('M32 5L44 17L32 29L20 17Z',jade),
    annotated_sutra:book,zhijing_notes:book+path('M23 8H31V57L27 53L23 57Z',red),
    temple_seal_map:path('M6 15L22 9L39 15L57 8V47L39 54L22 48L6 55Z',paper)+path('M9 36L20 20L28 32L38 27L44 35L50 24M23 12V45M39 16V52','none',ink)+disk(46,39,5,red,red),
    soul_bell:bell,cat_spirit_bell:bell+path('M13 22L32 14L51 22L44 8L32 14L20 8Z',red),
    red_paper_umbrella:path('M32 4V55Q39 61 40 52')+path('M4 32Q32 -14 60 32Q52 26 46 33Q39 27 32 33Q25 27 18 33Q10 26 4 32Z',red)+path('M18 32Q21 16 32 9Q43 16 46 32M32 9V32'),
    bronze_ruler:path('M24 6H40V58H24Z',brass)+path('M25 13H34M25 20H31M25 27H34M25 34H31M25 41H34M25 48H31','none',ink),
    bronze_hairpin:path('M28 21L32 57L36 21Z',brass)+disk(32,16,10,red)+disk(32,16,4,gold)+path('M22 16Q10 5 12 20L22 16M42 16Q54 5 52 20L42 16M51 20V35')+disk(51,38,3,jade),
    jade_comb:path('M6 29Q27 -4 58 29V35H6Z',jade)+path('M8 35V49M14 35V49M20 35V49M26 35V49M32 35V49M38 35V49M44 35V49M50 35V49M56 35V49','none',jade,4)+disk(32,25,5,brass),
    peace_pendant:path('M20 5L32 20L44 5M32 45V58','none',red,4)+disk(32,33,16,jade)+disk(32,33,6,ink),
    silver_collar:path('M22 9C-10 27 20 55 32 43C44 55 74 27 42 9','none','#dedcd9',5)+disk(32,47,7,red),
    republic_blouse:robe,cinnabar_cloak:robe,linen_sash:sash,cinnabar_sash:sash,cloth_shoes:shoe,straw_sandals:shoe,
    warmth_amber:loop+path('M32 15L47 25L51 42L33 56L13 42L16 25Z',fire)+path('M17 25L32 30L46 25M32 30L33 54M17 27L24 37L14 42'),
  };
  const keyName=id.replace(/^(cons|item|equip)_/,'');
  const tilt=/key|pin|ruler|talisman|umbrella|comb|page|notes|stub|sutra|striker/.test(keyName)?23:0;
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="b"><stop stop-color="#71412a"/><stop offset=".35" stop-color="#ebbc6c"/><stop offset="1" stop-color="#724528"/></linearGradient><radialGradient id="f"><stop stop-color="#fff8b7"/><stop offset="1" stop-color="#de5e19"/></radialGradient></defs><g stroke-linejoin="round" stroke-linecap="round" transform="rotate('+tilt+' 32 32)">'+(designs[keyName]||charm)+'</g></svg>';
  const uri='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  inventory.set(id,uri);
  return uri;
}
