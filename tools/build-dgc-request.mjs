#!/usr/bin/env node
// デ・ジ・キャラット「PARTY☆NIGHT (D-POP version)」三人立繪的 imagegen 請求。
// 參考圖：封面（使用者提供）＋令和のデ・ジ・キャラット官方角色圖。
// 用法：node tools/build-dgc-request.mjs <cover_temp_url> <dejiko_url> <puchiko_url> <usada_url>
import fs from 'node:fs';

const [cover, dejiko, puchiko, usada] = process.argv.slice(2);
if (!cover || !dejiko || !puchiko || !usada) {
  console.error('用法：node tools/build-dgc-request.mjs <cover_url> <dejiko_url> <puchiko_url> <usada_url>');
  process.exit(1);
}

const HEAD = `Use case: identity-preserve.
Asset type: exactly ONE isolated full-body anime character sprite for a browser dance rig.
Picture 1 is the D-POP version single jacket of PARTY☆NIGHT: five anime girls in party outfits crowded together over a neon stage background, cropped and overlapping each other, with the logo text "PARTY☆NIGHT" across the top, a "D-POP version" banner and a copyright line at the bottom. Picture 2 is the official character portrait of the same girl from the 令和のデ・ジ・キャラット official site; use it only for her face, hair and costume details, and ignore the circular frame and patterned background around it.
Primary request: reconstruct ONLY this selected girl as ONE complete full-body standing figure, drawn in the same polished anime illustration style as Picture 1. Keep her exact recognizable face, hair colour and hairstyle, eye colour, headgear and her D-POP party outfit exactly as shown for her in Picture 1, with the costume details confirmed by Picture 2. The jacket crops her body and hides parts of her behind the other girls, so redraw the hidden parts - both complete hands with all fingers, both legs, both shoes, the full skirt and the full head accessories - consistently with her own design.`;

const TAIL = `Remove the other four girls and every trace of them, the neon stage background, the spotlight beams, the "PARTY☆NIGHT" logo, the "D-POP version" banner, all letters, all text and the copyright line.
Composition: a single complete figure from the top of her hair to the soles of both shoes, standing upright and facing the viewer in a cheerful singing pose with one hand slightly raised, centred, with generous empty padding on all four sides. No clipping, no cropping, no stretching, no extra limbs, no duplicated hands, no floating accessories.
Background: one single flat, uniform, plain white background and nothing else.
Output: portrait image containing just the one selected full-body character.`;

const CHARS = [
  {
    key: 'dejiko',
    name: 'でじこ（デ・ジ・キャラット）',
    who: `Selected character: the girl in the lower centre of Picture 1, leaning forward between the others. She has short mint-green hair, pink inner cat ears, two large golden bell hair ornaments on either side of her head, big green eyes and a wide open smile. Her D-POP outfit is a white frilled blouse with a navy bow and a big golden bell at her chest, navy puffy short sleeves, a layered white-and-navy frilly party skirt and white frilled shoes. Picture 2 is her official portrait.`,
    refs: [cover, dejiko],
    file: 'dgc-dejiko',
  },
  {
    key: 'puchiko',
    name: 'ぷちこ（プチ・キャラット）',
    who: `Selected character: the girl on the left of Picture 1, next to the bottom-centre girl. She has light ash-brown hair with a small side braid, a yellow tiger-striped cat-ear hat with a tiny white flower on it, amber-brown eyes and a cheerful smile. Her D-POP outfit is a white sailor-style top with a green collar and green neckerchief, small yellow bell charms, a green-and-white frilly party skirt and white shoes. Picture 2 is her official portrait.`,
    refs: [cover, puchiko],
    file: 'dgc-puchiko',
  },
  {
    key: 'usada',
    name: 'うさだ（ラ・ビ・アン・ローズ）',
    who: `Selected character: the girl on the right of Picture 1, below the white-haired girl. She has long blonde hair tied with a huge dark red bow, pink-red eyes and an open singing smile. Her D-POP outfit is a white off-shoulder frilled top with red ribbon trim and a red heart ornament, a layered pink-and-white frilly party skirt and white shoes. Picture 2 is her official portrait.`,
    refs: [cover, usada],
    file: 'dgc-usada',
  },
];

const requests = CHARS.map(c => ({
  prompt: `${HEAD}\n${c.who}\n${TAIL}`,
  reference_images: c.refs.map(url => ({url, mime_type: 'image/png'})),
  aspect_ratio: '2:3',
  area: '2K',
  output_format: 'png',
  output_file: c.file,
}));

fs.writeFileSync('assets/ref/dgc-remade/imagegen-request.json', JSON.stringify({requests}, null, 1) + '\n');
fs.writeFileSync('assets/ref/dgc-remade/prompts.json', JSON.stringify(
  CHARS.map((c, i) => ({index: i, key: c.key, name: c.name, prompt: requests[i].prompt,
    reference_images: ['assets/ref/dgc-remade/cover.png', `assets/ref/dgc-remade/official-${c.key}.png`]})), null, 1) + '\n');
console.log('requests:', requests.length, '| prompt chars:', requests[0].prompt.length);
console.log('file: assets/ref/dgc-remade/imagegen-request.json');
