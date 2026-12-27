const scene = document.querySelector('#scene');
const nodesLayer = document.querySelector('#nodes');
const connections = document.querySelector('#connections');
const dialog = document.querySelector('#detail-dialog');
const content = document.querySelector('#dialog-content');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const svgNS = 'http://www.w3.org/2000/svg';
let map;
let nodeElements = new Map();
let edgeElements = new Map();
let step = -1;
let previousFocus = null;
let frame = 0;

const phases = [
  '01 / CONNECT',
  '02 / COMPOUND',
  '03 / GO DEEPER',
  '04 / BRING IT TOGETHER'
];

function makeSvg(tag, attributes) {
  const element = document.createElementNS(svgNS, tag);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}

function createMap() {
  const history = document.querySelector('#history-list');
  const ideaList = document.querySelector('#idea-list');
  document.querySelector('#idea-count').textContent = map.nodes.length;
  scene.classList.toggle('compact-labels', map.nodes.length > 12);
  for (const node of [...map.nodes].sort((a, b) => a.data.seriesPosition - b.data.seriesPosition)) {
    const item = document.createElement('li');
    const position = document.createElement('span');
    position.textContent = String(node.data.seriesPosition).padStart(2, '0');
    item.append(position, document.createTextNode(node.label));
    history.append(item);
    const listItem = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    const title = document.createElement('strong');
    title.textContent = node.label;
    const tool = document.createElement('span');
    tool.textContent = node.data.tool || node.type;
    button.append(title, tool);
    button.addEventListener('click', () => openNode(node, button));
    listItem.append(button);
    ideaList.append(listItem);
  }
  for (const edge of map.edges) {
    const line = makeSvg('line', { stroke: '#8b82b7', 'stroke-opacity': '.28', 'stroke-width': '1' });
    const pulse = makeSvg('circle', { r: '4', fill: '#ffcf80', opacity: '0' });
    connections.append(line, pulse);
    edgeElements.set(edge.id, { line, pulse });
  }
  for (const node of map.nodes) {
    const element = document.createElement('div');
    element.className = 'map-node';
    element.dataset.type = node.type;
    element.style.setProperty('--size', node.type === 'objective' ? '34px' : '22px');
    const core = document.createElement('span');
    core.className = 'node-core';
    const label = document.createElement('span');
    label.className = 'node-label';
    const type = document.createElement('small');
    type.textContent = node.data.tool || node.type;
    label.append(type, document.createTextNode(node.label));
    element.append(core, label);
    nodesLayer.append(element);
    nodeElements.set(node.id, element);
  }
  document.querySelector('#loading').remove();
  document.querySelector('#open-sensei').disabled = !map.nodes.some(node => node.data.sensei);
  if (map.metadata.onboardingUrl) {
    try {
      const url = new URL(map.metadata.onboardingUrl, window.location.href);
      if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('Unsupported onboarding URL protocol');
      const button = document.querySelector('#onboarding button');
      button.disabled = false;
      button.addEventListener('click', () => window.location.assign(url.href));
      document.querySelector('#onboarding-note').hidden = true;
    } catch (error) {
      document.querySelector('#onboarding-note').textContent = 'The onboarding link is unavailable.';
      console.error('Invalid onboarding URL:', error);
    }
  }
  updateStep();
  requestRender();
}

function openNode(node, trigger) {
  previousFocus = trigger;
  content.replaceChildren();
  const type = document.createElement('p');
  type.className = 'dialog-type';
  type.textContent = node.data.tool || node.type;
  const title = document.createElement('h3');
  title.id = 'detail-title';
  title.textContent = node.label;
  const summary = document.createElement('p');
  summary.textContent = node.data.summary;
  content.append(type, title, summary);
  if (node.data.artifact) {
    const artifact = node.data.artifact;
    const section = document.createElement('div');
    section.className = 'artifact';
    const label = document.createElement('span');
    label.className = 'artifact-label';
    label.textContent = artifact.label;
    section.append(label);
    if (artifact.kind === 'invitation') {
      const preview = document.createElement('div');
      preview.className = 'invitation';
      const subtitle = document.createElement('span');
      subtitle.textContent = artifact.subtitle;
      const headline = document.createElement('strong');
      headline.textContent = artifact.title;
      const details = document.createElement('small');
      details.textContent = artifact.details;
      preview.append(subtitle, headline, details);
      section.append(preview);
    } else if (artifact.kind === 'text') {
      const text = document.createElement('p');
      text.className = 'artifact-text';
      text.textContent = artifact.content;
      section.append(text);
    }
    content.append(section);
  }
  if (node.data.sensei) {
    const question = document.createElement('div');
    question.className = 'sensei-question';
    const heading = document.createElement('strong');
    heading.textContent = 'A QUESTION FROM YOUR SENSEI';
    const text = document.createElement('p');
    text.textContent = node.data.sensei.question;
    question.append(heading, text);
    const answer = document.createElement('p');
    answer.className = 'answer';
    answer.hidden = true;
    answer.setAttribute('aria-live', 'polite');
    for (const choice of node.data.sensei.choices) {
      const button = document.createElement('button');
      button.className = 'choice';
      button.type = 'button';
      button.textContent = choice.label;
      button.addEventListener('click', () => {
        answer.textContent = choice.response;
        answer.hidden = false;
      });
      question.append(button);
    }
    question.append(answer);
    content.append(question);
  }
  dialog.showModal();
  requestRender();
}

function updateStep() {
  const steps = [...document.querySelectorAll('.story-step')];
  const marker = storyMarker();
  let next = 0;
  for (const section of steps) if (section.getBoundingClientRect().top <= marker) next = Number(section.dataset.step);
  if (next !== step) {
    step = next;
    document.querySelector('#scene-phase').textContent = phases[step];
    requestRender();
  }
}

function storyMarker() {
  if (window.innerWidth > 760) return window.innerHeight * .5;
  const occupied = document.querySelector('.site-header').offsetHeight + document.querySelector('.scene-wrap').offsetHeight;
  return Math.min(window.innerHeight - 20, occupied + Math.max(0, window.innerHeight - occupied) * .2);
}

function storyState() {
  const sections = [...document.querySelectorAll('.story-step')];
  const marker = storyMarker();
  const current = sections[step].getBoundingClientRect();
  const next = sections[step + 1]?.getBoundingClientRect();
  const distance = next ? next.top - current.top : current.height;
  const progress = Math.max(0, Math.min(1, (marker - current.top) / Math.max(distance, 1)));
  const path = (map.metadata.demoPulsePath || []).map(id => map.edges.find(edge => edge.id === id)).filter(Boolean);
  const used = new Set();
  let active;
  let hint;
  let pulse = null;
  if (step === 1 && path.length) {
    const position = progress * path.length;
    const index = Math.min(Math.floor(position), path.length - 1);
    path.slice(0, index).forEach(edge => used.add(edge.source));
    const edge = path[index];
    const arrived = progress >= 1 || position - index >= .82;
    active = arrived ? edge.target : edge.source;
    if (arrived) used.add(edge.source);
    hint = edge.data?.explanation;
    pulse = { id: edge.id, progress: progress >= 1 ? 1 : position - index };
  } else {
    if (step > 1) path.forEach(edge => { used.add(edge.source); used.add(edge.target); });
    const focus = map.metadata.storyFocus?.[String(step)] || [];
    const item = focus[Math.min(Math.floor(progress * focus.length), focus.length - 1)];
    active = item?.nodeId;
    hint = item?.hint;
  }
  const node = map.nodes.find(item => item.id === active) || map.nodes[0];
  used.delete(node.id);
  return { progress, used, node, hint: hint || node.data.summary, pulse };
}

function project(node, index, width, height, story) {
  const p = node.data.position3d;
  const section = document.querySelector('[data-step="0"]').getBoundingClientRect();
  const progress = reducedMotion.matches ? 1 : Math.max(0, Math.min(1, (window.innerHeight - section.top) / (window.innerHeight * .8)));
  const x = (-105 + (index % 3) * 105) * (1 - progress) + p[0] * progress;
  const y = (-120 + Math.floor(index / 3) * 105) * (1 - progress) + p[1] * progress;
  const z = p[2] * progress;
  const position = step + story.progress;
  const angle = reducedMotion.matches ? 0 : .42 * Math.sin(position * 1.3);
  const rotatedX = x * Math.cos(angle) - z * Math.sin(angle);
  const rotatedZ = x * Math.sin(angle) + z * Math.cos(angle);
  const zoom = reducedMotion.matches ? 1 : 1 + .18 * (1 - Math.cos(position * Math.PI)) / 2;
  const radius = plotRadius(width);
  const scale = Math.min(width / 650, height / (window.innerWidth <= 760 ? 590 : 490), 1, (radius - 20) / (320 * 1.18)) * zoom;
  const perspective = 700 / (700 - rotatedZ);
  return { x: width / 2 + rotatedX * scale * perspective, y: height / 2 + y * scale * perspective };
}

function plotRadius(width) {
  if (window.innerWidth <= 760) return width / 2;
  return Math.max(100, window.innerWidth / 2 - Math.min(window.innerWidth * .34, 460) - 8);
}

function positionLabels(points, width, height) {
  const visibleNodes = map.nodes.filter(node => nodeElements.get(node.id).classList.contains('is-active'));
  const labelSizes = new Map(visibleNodes.map(node => {
    const label = nodeElements.get(node.id).querySelector('.node-label');
    return [node.id, { w: label.offsetWidth, h: label.offsetHeight }];
  }));
  const occupied = map.nodes.map(node => {
    const point = points.get(node.id);
    const radius = node.type === 'objective' ? 19 : 13;
    return { x: point.x - radius, y: point.y - radius, w: radius * 2, h: radius * 2, node: true };
  });
  const overlap = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  for (const node of visibleNodes) {
    const point = points.get(node.id);
    const element = nodeElements.get(node.id);
    const label = element.querySelector('.node-label');
    const { w, h } = labelSizes.get(node.id);
    const radius = node.type === 'objective' ? 17 : 11;
    const candidates = [
      { x: point.x + radius + 8, y: point.y - h / 2 },
      { x: point.x - radius - 8 - w, y: point.y - h / 2 },
      { x: point.x - w / 2, y: point.y - radius - 6 - h },
      { x: point.x - w / 2, y: point.y + radius + 6 }
    ].map((candidate, i) => ({ ...candidate, w, h, i }));
    const score = rect => occupied.reduce((sum, other) => sum + overlap(rect, other) * (other.node ? 6 : 1), 0) +
      Math.max(0, 5 - rect.x) * h * 2 + Math.max(0, rect.x + w - width + 5) * h * 2 +
      Math.max(0, 28 - rect.y) * w * 2 + Math.max(0, rect.y + h - height + 35) * w * 2;
    candidates.sort((a, b) => score(a) - score(b));
    const best = candidates[0];
    label.style.left = `${best.x - point.x + radius}px`;
    label.style.top = `${best.y - point.y + radius}px`;
    label.style.right = 'auto';
    label.style.transform = 'none';
    label.style.textAlign = best.i === 1 ? 'right' : best.i > 1 ? 'center' : 'left';
    occupied.push(best);
  }
}

function separatePoints(points, width, height) {
  const radius = plotRadius(width);
  for (let pass = 0; pass < 40; pass++) {
    for (let i = 0; i < map.nodes.length; i++) {
      const a = points.get(map.nodes[i].id);
      for (let j = i + 1; j < map.nodes.length; j++) {
        const b = points.get(map.nodes[j].id);
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distance = Math.hypot(dx, dy);
        const minimum = map.nodes[i].type === 'objective' || map.nodes[j].type === 'objective' ? 43 : 35;
        if (distance < minimum) {
          const x = distance ? dx / distance : 1;
          const y = distance ? dy / distance : 0;
          const shift = (minimum - distance) / 2;
          a.x -= x * shift;
          a.y -= y * shift;
          b.x += x * shift;
          b.y += y * shift;
        }
      }
    }
    for (const point of points.values()) {
      point.x = Math.max(width / 2 - radius + 20, Math.min(width / 2 + radius - 20, point.x));
      point.y = Math.max(28, Math.min(height - 35, point.y));
    }
  }
}

function render() {
  frame = 0;
  if (!map) return;
  const width = scene.clientWidth;
  const height = scene.clientHeight;
  const story = storyState();
  const points = new Map(map.nodes.map((node, index) => [node.id, project(node, index, width, height, story)]));
  separatePoints(points, width, height);
  for (const node of map.nodes) {
    const point = points.get(node.id);
    const element = nodeElements.get(node.id);
    element.style.left = `${point.x}px`;
    element.style.top = `${point.y}px`;
    element.classList.toggle('is-active', node.id === story.node.id);
    element.classList.toggle('is-used', story.used.has(node.id));
    element.classList.remove('is-arriving');
  }
  positionLabels(points, width, height);
  const path = map.metadata.demoPulsePath || [];
  const activeEdgeIndex = story.pulse ? path.indexOf(story.pulse.id) : -1;
  for (const edge of map.edges) {
    const from = points.get(edge.source);
    const to = points.get(edge.target);
    const { line, pulse } = edgeElements.get(edge.id);
    line.setAttribute('x1', from.x);
    line.setAttribute('y1', from.y);
    line.setAttribute('x2', to.x);
    line.setAttribute('y2', to.y);
    const index = path.indexOf(edge.id);
    const isUsed = index >= 0 && (step > 1 || (step === 1 && index < activeEdgeIndex));
    const isActive = story.pulse?.id === edge.id;
    line.setAttribute('stroke', isActive ? '#ffc77b' : isUsed ? '#75d9f3' : '#8b82b7');
    line.setAttribute('stroke-opacity', isActive ? '.9' : isUsed ? '.65' : '.28');
    line.setAttribute('stroke-width', isActive ? '2' : '1');
    if (isActive && !reducedMotion.matches) {
      pulse.setAttribute('cx', from.x + (to.x - from.x) * story.pulse.progress);
      pulse.setAttribute('cy', from.y + (to.y - from.y) * story.pulse.progress);
      pulse.setAttribute('opacity', '1');
      if (story.pulse.progress > .82) nodeElements.get(edge.target).classList.add('is-arriving');
    } else pulse.setAttribute('opacity', '0');
  }
  for (const [selector, text] of [
    ['#hint-type', `CURRENT · ${story.node.data.tool || story.node.type}`],
    ['#hint-title', story.node.label],
    ['#hint-text', story.hint]
  ]) {
    const element = document.querySelector(selector);
    if (element.textContent !== text) element.textContent = text;
  }
}

function requestRender() {
  if (!frame) frame = requestAnimationFrame(render);
}

window.addEventListener('scroll', () => { updateStep(); requestRender(); }, { passive: true });
window.addEventListener('resize', () => { updateStep(); requestRender(); });
reducedMotion.addEventListener('change', requestRender);
document.querySelector('#open-sensei').addEventListener('click', (event) => {
  const node = map.nodes.find(item => item.data.sensei);
  if (node) openNode(node, event.currentTarget);
});
document.querySelector('#close-dialog').addEventListener('click', () => dialog.close());
document.querySelector('#back-to-map').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => {
  if (previousFocus) previousFocus.focus({ preventScroll: true });
  requestRender();
});

fetch('map.json')
  .then(response => {
    if (!response.ok) throw new Error(`Could not load map (${response.status})`);
    return response.json();
  })
  .then(data => { map = data; createMap(); })
  .catch(error => {
    document.querySelector('#loading').textContent = 'The map could not be loaded. Please try again.';
    console.error(error);
  });
