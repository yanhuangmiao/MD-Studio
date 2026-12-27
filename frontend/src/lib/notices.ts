import noticesJson from '../assets/third-party-notices.json';

export const MD_STUDIO_VERSION_LABEL = 'v0.3.0 Beta';
export const PROJECT_LICENSE_NAME = 'GPL-3.0-only';
export const MD_STUDIO_AUTHOR = 'yanhuangmiao';

export function buildThirdPartyNoticeHtmlBlock(): string {
  const payload = JSON.stringify(noticesJson).replace(/<\/script/gi, '<\\/script').replace(/</g, '\\u003c');
  return `<script type="application/json" id="mdstudio-third-party-notices">${payload}</script>\n` +
    `<!-- MD Studio is licensed under GPL-3.0-only. Third-party copyright notices and license texts (including KaTeX SIL OFL 1.1 fonts and Apache-2.0 mhchem) are embedded in the non-executable script tag above. -->`;
}

export interface AboutNoticeGroup {
  label: string;
  items: { name: string; version: string; license: string }[];
}

export function getThirdPartyNoticeGroups(): AboutNoticeGroup[] {
  const map = new Map<string, { name: string; version: string; license: string }[]>();
  for (const item of noticesJson as { name: string; version: string; license: string }[]) {
    const list = map.get(item.license) || [];
    list.push({ name: item.name, version: item.version, license: item.license });
    map.set(item.license, list);
  }
  return Array.from(map.entries())
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
    .map(([label, items]) => ({ label, items }));
}
