// Project-independent Figma Token & Layout Audit / Auto-Bind script for use_figma.
// Checks and optionally fixes:
//   1. Unbound spacing (padding*, itemSpacing, counterAxisSpacing) -> snaps to local FLOAT space tokens
//   2. Unbound cornerRadius -> snaps to local FLOAT radius tokens
//   3. Unbound Text Styles (TEXT nodes without textStyleId)
//   4. Double-spacer 1px RECTANGLE dividers inside vertical Auto Layouts with itemSpacing >= 8
//   5. Tight card lists (vertical Auto Layout with >= 2 large bordered cards and itemSpacing < 12)
//   6. Asymmetric 4-sided padding on containers (Drawer Body, Sheet Body, Card, Page)
//   7. Clipped OUTSIDE strokes inside clipsContent=true parents
//
// Usage:
//   Set TARGET_PAGE ('Components', 'Screens', or proposal page name) and MODE ('audit' | 'fix').

const TARGET_PAGE = 'Screens'; // 'Components' | 'Screens' | any page name
const MODE = 'audit';          // 'audit' | 'fix'

const page = figma.root.children.find(p => p.name === TARGET_PAGE);
if (!page) throw new Error(`Page "${TARGET_PAGE}" not found`);
await figma.setCurrentPageAsync(page);

// 1. Discover local FLOAT spacing & radius variables dynamically
const floatVars = await figma.variables.getLocalVariablesAsync('FLOAT');
const spaceVars = [];
const radiusVars = [];

for (const v of floatVars) {
  const col = await figma.variables.getVariableCollectionByIdAsync(v.variableCollectionId);
  const modeId = col?.defaultModeId || Object.keys(v.valuesByMode)[0];
  const rawVal = v.valuesByMode[modeId];
  if (typeof rawVal !== 'number') continue;
  const n = v.name.toLowerCase();
  if (n.includes('space') || n.includes('spacing') || n.includes('gap') || v.scopes?.includes('GAP')) {
    spaceVars.push({ v, name: v.name, val: rawVal });
  } else if (n.includes('radius') || n.includes('radii') || v.scopes?.includes('CORNER_RADIUS')) {
    radiusVars.push({ v, name: v.name, val: rawVal });
  }
}
spaceVars.sort((a, b) => a.val - b.val);
radiusVars.sort((a, b) => a.val - b.val);

const maxSpace = spaceVars.length ? spaceVars[spaceVars.length - 1].val : 32;
const space12 = spaceVars.find(x => x.val === 12) || spaceVars.find(x => x.val >= 12);

function pickNearest(list, val) {
  let best = list[0];
  let bestDiff = Math.abs(val - best.val);
  for (const item of list) {
    const d = Math.abs(val - item.val);
    if (d < bestDiff || (d === bestDiff && item.val > best.val)) {
      best = item;
      bestDiff = d;
    }
  }
  return best;
}

function hasVisiblePaint(arr) {
  return Array.isArray(arr) && arr.some(p => p.visible !== false);
}

function isBorderedCard(n) {
  if (n.type !== 'FRAME' && n.type !== 'INSTANCE') return false;
  return n.height >= 52 && hasVisiblePaint(n.fills) && hasVisiblePaint(n.strokes);
}

const textStyles = await figma.getLocalTextStylesAsync();

const stats = {
  mode: MODE,
  page: TARGET_PAGE,
  spaceTokens: spaceVars.map(x => `${x.name}=${x.val}`),
  radiusTokens: radiusVars.map(x => `${x.name}=${x.val}`),
  textStyleCount: textStyles.length,
  unboundSpacing: 0,
  unboundRadius: 0,
  unboundTextStyles: 0,
  doubleSpacerDividers: 0,
  tightCardLists: 0,
  clippedOutsideStrokes: 0,
  asymmetricContainers: [],
  samples: { spacing: [], radius: [], text: [], dividers: [], tightCards: [], clipped: [] },
};

const CONTAINER_HINTS = /drawer body|sheet body|modal body|card|review page|panel body/i;

function walk(node) {
  if (node.type === 'INSTANCE') return;

  // Text Style check
  if (node.type === 'TEXT') {
    if (textStyles.length > 0 && !node.textStyleId) {
      stats.unboundTextStyles++;
      if (stats.samples.text.length < 20) {
        stats.samples.text.push({ id: node.id, name: node.name, size: node.fontSize });
      }
    }
    return;
  }

  if ('layoutMode' in node && node.layoutMode !== 'NONE') {
    const bv = node.boundVariables || {};
    for (const prop of ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'itemSpacing', 'counterAxisSpacing']) {
      const val = node[prop];
      if (typeof val === 'number' && val > 0 && val <= maxSpace && !bv[prop]) {
        if (MODE === 'fix' && spaceVars.length) {
          node.setBoundVariable(prop, pickNearest(spaceVars, val).v);
        } else {
          stats.unboundSpacing++;
          if (stats.samples.spacing.length < 20) {
            stats.samples.spacing.push({ id: node.id, name: node.name, prop, val });
          }
        }
      }
    }

    // Double-spacer 1px RECTANGLE divider check inside vertical Auto Layout
    if (node.layoutMode === 'VERTICAL' && node.itemSpacing >= 8 && 'children' in node) {
      for (const ch of node.children) {
        if (ch.type === 'RECTANGLE' && Math.round(ch.height) === 1 && ch.width >= 100) {
          stats.doubleSpacerDividers++;
          if (stats.samples.dividers.length < 20) {
            stats.samples.dividers.push({ id: ch.id, parentId: node.id, parentName: node.name, gap: node.itemSpacing });
          }
        }
      }

      // Tight card list check (< 12px gap between >= 2 large bordered cards)
      const cards = node.children.filter(isBorderedCard);
      if (cards.length >= 2 && node.itemSpacing < 12) {
        if (MODE === 'fix' && space12) {
          node.setBoundVariable('itemSpacing', space12.v);
        } else {
          stats.tightCardLists++;
          if (stats.samples.tightCards.length < 15) {
            stats.samples.tightCards.push({ id: node.id, name: node.name, gap: node.itemSpacing, cardCount: cards.length });
          }
        }
      }
    }

    // Asymmetric 4-sided container padding check
    if (CONTAINER_HINTS.test(node.name) && node.height >= 80) {
      const p = [node.paddingTop, node.paddingRight, node.paddingBottom, node.paddingLeft];
      if (p.some(x => x > 0) && new Set(p).size > 1 && stats.asymmetricContainers.length < 20) {
        stats.asymmetricContainers.push({ id: node.id, name: node.name, pad: p });
      }
    }
  }

  // Radius check
  if ('cornerRadius' in node && typeof node.cornerRadius === 'number' && node.cornerRadius > 0) {
    const bv = node.boundVariables || {};
    const r = node.cornerRadius;
    const isTiny = Math.min(node.width, node.height) <= 6;
    if (!bv.topLeftRadius && (!isTiny || r >= 100) && radiusVars.length) {
      if (MODE === 'fix') {
        const tok = pickNearest(radiusVars, r);
        for (const cp of ['topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius']) {
          node.setBoundVariable(cp, tok.v);
        }
      } else {
        stats.unboundRadius++;
        if (stats.samples.radius.length < 20) {
          stats.samples.radius.push({ id: node.id, name: node.name, r });
        }
      }
    }
  }

  // Clipped OUTSIDE strokes check
  if (
    'strokeAlign' in node &&
    node.strokeAlign === 'OUTSIDE' &&
    Array.isArray(node.strokes) &&
    node.strokes.length > 0 &&
    node.parent &&
    'clipsContent' in node.parent &&
    node.parent.clipsContent
  ) {
    if (MODE === 'fix') {
      node.strokeAlign = 'INSIDE';
    } else {
      stats.clippedOutsideStrokes++;
      if (stats.samples.clipped.length < 15) {
        stats.samples.clipped.push({ id: node.id, name: node.name, parent: node.parent.name });
      }
    }
  }

  if ('children' in node) {
    for (const ch of node.children) walk(ch);
  }
}

if (TARGET_PAGE === 'Components') {
  const mains = $fig.query('COMPONENT, COMPONENT_SET', page).toArray().filter(n => n.parent?.type !== 'COMPONENT_SET');
  for (const m of mains) {
    if (m.type === 'COMPONENT_SET') {
      for (const v of m.children) walk(v);
    } else {
      walk(m);
    }
  }
} else {
  const steps = $fig.query('FRAME[name^="Step ·"]', page).toArray();
  if (steps.length) {
    for (const step of steps) {
      const states = step.children.find(c => c.name === 'States');
      if (!states) continue;
      for (const pair of states.children) {
        const themes = pair.children?.find(c => c.name === 'Themes');
        const frames = themes ? themes.children : [pair];
        for (const f of frames) walk(f);
      }
    }
  } else {
    for (const ch of page.children) walk(ch);
  }
}

return stats;
