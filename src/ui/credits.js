// Credits screen (title → Credits). Asset authors: the models came from Sketchfab / Fab "free download" pages and
// their author names were not kept, so they are thanked collectively; tools and libraries are listed by name.
const L = (h, items) => `<div style="margin:14px 0 4px;color:#c9a27a;letter-spacing:.3em;font-size:.8em">${h}</div>` +
  items.map((t) => `<div style="opacity:.78;font-size:.72em;letter-spacing:.12em;line-height:1.7">${t}</div>`).join('');
export const CREDITS_HTML = `<div style="max-width:min(760px,86vw);text-align:center;text-transform:none">
<div style="font:italic 1.05em Georgia,serif;letter-spacing:.06em;color:#e0c8b8;margin:6px 0 10px">
Thanks to all the good people who made their work free —<br>so that fewer tokens were eaten and less toil was needed.</div>
${L('MADE BY', ['SaYo · for two', 'built with Claude'])}
${L('3D MODELS & ANIMATION', ['the generous artists of Sketchfab and Fab (free downloadable models, characters and scans)',
    'Paragon animations — Epic Games', 'Bento Pack dark fantasy characters — Pedro Bento', 'The Unvermeidlich Ghost — Darkness of Eclipse', 'Mutant — Sketchfab', 'Monster Hunter\'s .666 Cal Revolver — jeandiz (CC BY 4.0, modified)',
    'Infinite, 3D Head Scan — Lee Perry-Smith, www.triplegangers.com (CC BY 3.0, modified)'])}
${L('TEXTURES', ['Poly Haven (CC0) — rock, brick, wood, slate and tile scans'])}
${L('ENGINE & LIBRARIES', ['three.js', 'PeerJS', 'esbuild', 'Blender'])}
</div>`;
