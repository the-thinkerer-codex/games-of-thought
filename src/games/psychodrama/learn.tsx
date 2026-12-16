import { useState } from 'react';
import { Head, open } from '../../ui/kit';
import { FRAMEWORK_CITE, groups, ingredients, inGroup } from './ingredients';

const TABS = ['The idea', 'How to read', 'The six groups', 'All ingredients', 'What is missing', 'Sources'] as const;
type Tab = (typeof TABS)[number];
const reported = ingredients.filter(i => i.status);
const ext = (href: string, text: string) => <a href={href} target="_blank" rel="noopener noreferrer">{text}</a>;

function Idea() {
  return <><h2>The big idea</h2>
    <p>Stories are not just information. They are <b>experiences</b>, and what makes them gripping is that they set off the same motivational machinery we use in real life. A monster in the dark engages our fear of predators. A cheat getting caught engages our sense of fairness. A child in danger engages our urge to protect. A rival’s promotion engages envy.</p>
    <p>The Motivational-Ingredient Framework (Dubourg, Baumard and colleagues, 2026) turns this into a catalogue. Each <b>ingredient</b> is a feature of story content, tied to one specific evolved motivation. Stories are then <b>mixtures</b> of ingredients, a little as a dish is a mixture of foods, and you can compare works by their ingredient profiles.</p>
    <p>Each row of the authors’ catalogue connects four things: the <b>adaptive problem</b> a motivation evolved to solve, the <b>cues</b> that switch it on, the motivation itself, and the <b>story feature</b> that supplies those cues. Fiction, on this view, works by delivering such cues artificially, the way a painted predator still makes the heart jump.</p>
    <p>The ingredients fall into six groups: <b>Self</b>, <b>Threats</b>, <b>Cooperation</b>, <b>Competition</b>, <b>Mating</b> and <b>Kin</b>. The framework is deliberately fine-grained: for example, it separates the fear of predators from the fear of aggressors, because they are different mechanisms that respond to different cues.</p>
    <h3>What this game borrows, and what it does not</h3>
    <ul><li>The authors use the ingredients mainly to describe <b>whole works</b>. This game uses them as a <b>reading vocabulary</b> for single moments and single characters. That is my adaptation, not their method.</li>
      <li>The authors rate works on a 0 to 4 scale, from absent to dominant. The strength scale here (Present, Clear, Strong, Dominant) is a similar idea at passage level.</li>
      <li>Ingredients describe what story content <b>engages</b>. A character’s own conscious reason may differ, which is why the reader has an optional box for what the passage stirs in you.</li></ul></>;
}

function How() {
  return <><h2>How to read with it</h2>
    <ol><li><b>Start from what happens, not from a label.</b> Who does what, says what, avoids what? Motivation shows in choices, attention and cost.</li>
      <li><b>Collect cues.</b> A cue is a concrete detail: bare pantry, medal turned to catch the light, hand over the mouth. Highlight these lines first.</li>
      <li><b>Propose an ingredient.</b> Ask which mechanism would explain why this character acts this way here. Use the “look for” cues in the reference tab as a checklist.</li>
      <li><b>Test a rival.</b> Name one other ingredient that could explain the same lines, and say what in the text favours yours.</li>
      <li><b>Set a strength.</b> Is it a passing note (Present) or what the scene is about (Dominant)?</li>
      <li><b>Notice yourself.</b> What do you feel reading it? Your own reaction is data about what the scene engages.</li></ol>
    <h3>A worked example</h3>
    <blockquote><p>“Your father owed me four hundred crowns,” the Baron said to Anselm, not to Marta. “I intend to collect before the thaw.” Anselm’s face went red, and his hands closed into fists at his sides. Marta stepped between them. “Then you will have to wait for the harvest,” she said evenly, “because there is nothing else in this house worth taking.”</p></blockquote>
    <p className="muted">An invented passage written for this app.</p>
    <ul><li><b>Anselm: Anger.</b> Cues: a cost is being imposed on him (the debt), the red face, the fists. Rival: <i>Shame</i>, since the Baron addressed him as a debtor’s son. Nothing in the lines shows him withdrawing, so I lean to anger, Strong.</li>
      <li><b>Marta: Familial love</b> (Clear) and <b>Moral blame</b> or <b>Status-seeking</b> as weaker rivals. Cue: she steps between her brother and the Baron. Her calm answer shows control, not the absence of feeling.</li>
      <li><b>The Baron: Resource accumulation and Status-seeking.</b> Cues: he demands payment and, a few lines earlier in the story, adjusts his coat so the medal shows.</li></ul>
    <p>Notice that three characters in one short exchange give three different readings, and that each has an alternative worth stating. That is normal.</p>
    <h3>Common mistakes</h3>
    <ul><li><b>Naming an emotion instead of a mechanism.</b> “Sad” is a feeling; ask what the sadness is about (loss of a child engages parental care).</li>
      <li><b>Stopping at one ingredient.</b> Real scenes are mixtures, often three or four at once. Choose the one or two doing the most work.</li>
      <li><b>Mistaking presence for dominance.</b> A detail can be there without being what the scene is for.</li>
      <li><b>Reading in what is not there.</b> If you cannot point to a line, say the evidence is thin and lower the strength.</li>
      <li><b>Treating an ingredient as a diagnosis.</b> It describes a moment of a story, not a person.</li></ul>
    <div className="bar"><button className="primary" onClick={() => open('psychodrama', { m: 'primer' })}>Practise on 11 short examples</button></div></>;
}

const Groups = () => <><h2>The six groups</h2>
  <p className="muted">Counts are from this app’s list (preprint names plus four reported additions).</p>
  {groups.map(g => <section key={g.id}><h3>{g.id} <small className="muted">({inGroup(g.id).length})</small></h3><p>{g.blurb}</p><p className="muted">{inGroup(g.id).map(i => i.name + (i.status ? ' *' : '')).join(', ')}</p></section>)}
  <section><h3>Telling neighbours apart</h3><ul>
    <li><b>Fear of predators vs fear of aggressors.</b> Monsters and beasts versus people who intend harm.</li>
    <li><b>Shame vs embarrassment vs guilt.</b> Shame is a judgement of your worth, embarrassment a small public slip, guilt a wrong you did to someone.</li>
    <li><b>Anger vs revenge.</b> Anger is a response to unfair treatment; revenge is a plan to make someone pay.</li>
    <li><b>Romantic partner choice vs sexual attraction vs desire vs long-term love.</b> Weighing a partner, being drawn by a body, seeking sex, and enduring devotion.</li>
    <li><b>Parental care, protection and investment.</b> Tending, guarding, and long effort for a child (see “What is missing”).</li>
    <li><b>Friendship vs coalitional affiliation vs affiliation.</b> A loyal bond with a person, belonging to a team, and the general wish to be close to others.</li></ul></section></>;

const Reference = () => <><h2>All ingredients</h2><p className="muted">My own wording, as teaching aids. For the authors’ definitions, use the paper. * means reported in later papers, not confirmed in the preprint list.</p>
  {groups.map(g => <section key={g.id}><h3>{g.id}</h3><ul className="rows">{inGroup(g.id).map(i => <li key={i.id}><div className="ing"><b>{i.name}{i.status ? ' *' : ''}</b><span>{i.means}</span><small>Look for: {i.lookFor.join('; ')}.</small></div></li>)}</ul></section>)}</>;

const Missing = () => <><h2>What is missing from the list</h2>
  <p>The published paper lists <b>48</b> ingredients (Self 11, Threats 5, Cooperation 17, Competition 4, Mating 7, Kin 4). The authors’ April 2025 preprint, the only full list I could read, has <b>44</b> (Self 9, Threats 5, Cooperation 16, Competition 4, Mating 7, Kin 3). I could not open the published Table 1, so I cannot name the four additions with certainty.</p>
  <p>What I could find is ingredient names used in a 2026 study that applied the 48-ingredient framework to video games. They are in this app marked with *:</p>
  <ul className="rows">{reported.map(i => <li key={i.id}><div className="ing"><b>{i.name} <small className="muted">({i.group})</small></b><span>{i.means}</span></div></li>)}</ul>
  <h3>How well this fits the counts</h3>
  <ul><li><b>Cooperation 16 → 17:</b> Affiliation fits.</li>
    <li><b>Kin 3 → 4:</b> fits if the preprint’s single “parental care” became two: parental protection and parental investment. That would make four Kin ingredients with kin sexual disgust and familial love.</li>
    <li><b>Self 9 → 11:</b> explanation-seeking is one. A second Self addition is not identified. One commentator also mentions a “planning and reflection” ingredient in the paper’s list, which may be a rename of mental time travel or may be new; I cannot tell which.</li></ul>
  <p><b>So the honest status:</b> three or four of the additions are likely, the placement is my inference from the counts, and at least one is still unidentified. “Parental care” is kept in this app because it is in the preprint, but it may have been split in the final paper.</p>
  <h3>How to complete it exactly</h3>
  <p>Open Table 1 of the published paper ({ext('https://doi.org/10.1037/rev0000648', 'doi.org/10.1037/rev0000648')}), which gives each ingredient with its definition and cues. Send me the ingredient names and I will update the app, or edit <code>src/games/psychodrama/ingredients.ts</code> yourself. The authors’ companion site also has a page of ingredients and their codebook, whose location is given in the Sources tab.</p>
  <h3>One reviewer’s critique</h3>
  <p>The researcher Rob Kurzban, in a post about the paper, suggests the framework lacks a row for trust and distrust, does not capture where a character stands in time relative to a goal (hope, dread, nostalgia), and fits awe poorly because awe has no obvious goal. Treat these as one outsider’s proposals, not settled problems, but they are good things to notice when a passage does not fit any ingredient well.</p></>;

const Sources = () => <><h2>Sources and where to go deeper</h2><ul>
  <li><b>The paper:</b> {FRAMEWORK_CITE}. {ext('https://doi.org/10.1037/rev0000648', 'doi.org/10.1037/rev0000648')}</li>
  <li><b>The authors’ site:</b> {ext('https://motivational-ingredients.com/', 'motivational-ingredients.com')}. It presents the ingredients, hundreds of annotated stories and a tool to annotate your own story. Its scores for most works are language-model outputs and may be wrong; only the works the authors checked in the paper’s Table 2 are verified.</li>
  <li><b>The authors’ codebook and materials:</b> the site points to {ext('https://osf.io/j9xy3', 'osf.io/j9xy3')}.</li>
  <li><b>A critical reading:</b> Rob Kurzban, “The Recipe for Hamlet”, on his Living Fossils newsletter: {ext('https://thelivingfossils.substack.com/p/the-recipe-for-hamlet', 'thelivingfossils.substack.com')}.</li>
  <li><b>The framework used on games:</b> a 2026 study annotating 11,359 video games on the 48 ingredients (“The Prosocial Turn in Video Games”, Javelle and colleagues), which is where I found the extra ingredient names.</li></ul>
  <p className="muted">This app is an independent reading aid and is not affiliated with the authors. The ingredient wording here is mine.</p></>;

export function Learn() {
  const [tab, setTab] = useState<Tab>('The idea');
  return <><Head title="Learn the framework" line="Stories as mixtures of motivational ingredients." /><a className="back" href="#/psychodrama">← Back</a>
    <div className="bar" role="tablist" aria-label="Sections">{TABS.map(t => <button key={t} role="tab" aria-selected={t === tab} className={'chip' + (t === tab ? ' on' : '')} onClick={() => setTab(t)}>{t}</button>)}</div>
    <p className="muted"><small>List used here: the authors’ April 2025 preprint (44 ingredients) plus four reported additions. The published paper has 48.</small></p>
    <div role="tabpanel">{tab === 'The idea' ? <Idea /> : tab === 'How to read' ? <How /> : tab === 'The six groups' ? <Groups /> : tab === 'All ingredients' ? <Reference /> : tab === 'What is missing' ? <Missing /> : <Sources />}</div></>;
}
