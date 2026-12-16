// The Motivational-Ingredient Framework (Dubourg, Thouzeau, Beuchot, Bonard, Boyer, Chevallier, Clasen, … & Baumard, 2026,
// "Carving Stories at Their Natural Joints", Psychological Review, doi:10.1037/rev0000648; companion site motivational-ingredients.com).
// The idea: stories hold attention by carrying cues that trigger evolved motivational mechanisms.
// NAMES and GROUPS follow the authors' April 2025 preprint (44 ingredients). The published paper lists 48, in the same six groups
// (Self 11, Threats 5, Cooperation 17, Competition 4, Mating 7, Kin 4), and I could not read the four additions. Definitions and
// "look for" cues below are my own wording, not the authors' text, and are teaching aids rather than their codebook.
// Four more (marked status: 'reported') are named in later papers that use the 48-ingredient list; see the Learn page.
export type Group = 'Self' | 'Threats' | 'Cooperation' | 'Competition' | 'Mating' | 'Kin';
export interface Ingredient { id: string; name: string; group: Group; means: string; lookFor: string[]; status?: 'reported' }
export const groups: { id: Group; blurb: string }[] = [
  { id: 'Self', blurb: 'Looking after your own body, knowledge and future.' },
  { id: 'Threats', blurb: 'Keeping away from things that can hurt or contaminate you.' },
  { id: 'Cooperation', blurb: 'Getting along: trust, morality, belonging, and what happens when it breaks.' },
  { id: 'Competition', blurb: 'Rivalry: standing, resentment and the sting of others’ fortunes.' },
  { id: 'Mating', blurb: 'Choosing, wanting and keeping a romantic or sexual partner.' },
  { id: 'Kin', blurb: 'Family bonds and the protection of relatives.' },
];
const I = (id: string, name: string, group: Group, means: string, ...lookFor: string[]): Ingredient => ({ id, name, group, means, lookFor });
/** Named in later papers that use the 48-ingredient framework, but not confirmed against the paper's Table 1. Placement is mine. */
const R = (...a: Parameters<typeof I>): Ingredient => ({ ...I(...a), status: 'reported' });
export const ingredients: Ingredient[] = [
  I('hunger', 'Hunger', 'Self', 'The pull toward food when the body needs it.', 'Food, feasts or scarcity are described', 'A character acts to get something to eat'),
  I('thirst', 'Thirst', 'Self', 'The pull toward water or drink.', 'Drought, a spring, a longed-for drink', 'A character’s behaviour is shaped by needing water'),
  I('temperature', 'Feeling cold or hot', 'Self', 'Discomfort from heat or cold and the urge to fix it.', 'Freezing, scorching or shelter from weather', 'A character seeks warmth, shade or cooler air'),
  I('sleepiness', 'Sleepiness', 'Self', 'The pull toward rest and sleep.', 'Exhaustion, a bed, nodding off', 'A character cannot or will not sleep'),
  I('curiosity', 'Curiosity', 'Self', 'Wanting to find out what is unknown or puzzling.', 'A mystery, an odd phenomenon, an unopened door', 'A character explores or investigates for its own sake'),
  I('skill', 'Skill acquisition', 'Self', 'Wanting to get better at something through practice.', 'Training, apprenticeship, rehearsal', 'A character is shown improving at a craft or technique'),
  I('accumulation', 'Resource accumulation', 'Self', 'Building up wealth, goods or stores.', 'Savings, property, stockpiles, a growing business', 'A character’s effort goes into holding or increasing possessions'),
  I('foraging', 'Resource foraging', 'Self', 'Searching a place for things worth taking.', 'Rich landscapes, scavenging, prospecting', 'A character travels or searches to find resources'),
  I('time-travel', 'Mental time travel', 'Self', 'Planning ahead or replaying the past in the mind.', 'Detailed planning, rehearsing outcomes, long recollection', 'A character’s present act is organised around a future or past'),
  I('fear-predators', 'Fear of predators', 'Threats', 'Alarm at creatures that could hunt or eat you.', 'Teeth, claws, shadows, monsters, a beast in the dark', 'A character flees, hides or freezes before something predatory'),
  I('fear-aggressors', 'Fear of aggressors', 'Threats', 'Alarm at people who mean harm.', 'A menacing villain, armed strangers, threats of violence', 'A character avoids or escapes a dangerous person'),
  I('fear-heights', 'Fear of heights', 'Threats', 'Dread of falling.', 'Cliffs, flimsy bridges, looking down', 'A character’s caution or terror comes from a drop'),
  I('disgust', 'Disgust', 'Threats', 'Revulsion at what could carry disease or contamination.', 'Rot, filth, bodily fluids, vermin, sores', 'A character recoils, gags or avoids touching something'),
  I('pain', 'Pain aversion', 'Threats', 'Wanting to avoid or escape physical pain.', 'Injury, torture, illness, a painful procedure', 'A character’s choice is driven by avoiding hurt'),
  I('pride', 'Pride', 'Cooperation', 'Satisfaction in having done something others value.', 'Achievement witnessed by others', 'A character shows or savours what they accomplished'),
  I('shame', 'Shame', 'Cooperation', 'The pain of being judged as lacking or bad by others.', 'Mockery, exposure, a fall in others’ esteem', 'A character hides, withdraws or lowers their eyes'),
  I('moral-pride', 'Moral pride', 'Cooperation', 'Satisfaction at living up to one’s own moral standards.', 'A rule kept at a cost, honour upheld', 'A character is drawn to act on principle even when it is hard'),
  I('guilt', 'Guilt', 'Cooperation', 'Distress at having wronged someone, with the urge to make amends.', 'Harm done, even by accident; apology; atonement', 'A character confesses, repairs or is tormented by what they did'),
  I('warmth', 'Warmth', 'Cooperation', 'Signalling goodwill and readiness to cooperate.', 'Kindness, welcome, generosity', 'A character puts others at ease or offers help'),
  I('moral-blame', 'Moral blame', 'Cooperation', 'Condemning others for wrongdoing.', 'Accusation, outrage, a culprit named', 'A character judges or curses someone for what they did'),
  I('moral-praise', 'Moral praise', 'Cooperation', 'Honouring others for virtue or sacrifice.', 'Heroism, self-sacrifice, admiration for goodness', 'A character is celebrated or reveres another’s conduct'),
  I('revenge', 'Revenge', 'Cooperation', 'Wanting to make a wrongdoer pay.', 'Retaliation, a plot for payback', 'A character’s plans centre on punishing someone'),
  I('forgiveness', 'Forgiveness', 'Cooperation', 'Letting go of a grievance and restoring the relationship.', 'Pardon after harm, reconciliation', 'A character releases someone from a debt of blame'),
  I('compassion', 'Compassion', 'Cooperation', 'Being moved to help someone suffering or vulnerable.', 'A fragile, wronged or suffering figure', 'A character tends, comforts or rescues'),
  I('partner-choice', 'Cooperative partner choice', 'Cooperation', 'Sizing up who is trustworthy and competent to team up with.', 'Testing a stranger, weighing a recruit, forming an alliance', 'A character decides whom to rely on'),
  I('friendship', 'Friendship', 'Cooperation', 'Loyal, lasting bonds with non-kin.', 'Long companionship, helping a friend at cost', 'A character stands by a friend'),
  I('humor', 'Humor', 'Cooperation', 'Light mockery or play that bonds or deflates.', 'Jokes, banter, comic misfortune', 'Characters laugh together or at someone harmlessly'),
  I('embarrassment', 'Embarrassment', 'Cooperation', 'The flush of a small social slip.', 'A gaffe, a broken norm in public, awkwardness', 'A character blushes or tries to cover a blunder'),
  I('reasoning', 'Reasoning', 'Cooperation', 'Arguing, justifying and persuading.', 'Debate, rhetoric, the case for and against', 'A character builds or contests an argument'),
  I('coalition', 'Coalitional affiliation', 'Cooperation', 'Belonging to a team, faction or tribe against others.', 'Insignia, loyalty oaths, “us and them”', 'A character joins, defends or is defined by a group'),
  I('status', 'Status-seeking', 'Competition', 'Climbing or defending a place in a hierarchy.', 'Rank, promotion, display, being looked up to', 'A character acts to be seen as higher or more respected'),
  I('envy', 'Envy and jealousy', 'Competition', 'Resentment at another’s advantage.', 'A rival’s luck, a comparison that stings', 'A character gossips, belittles or schemes against someone better off'),
  I('anger', 'Anger', 'Competition', 'Rage at being treated unfairly or exploited.', 'An insult, an imposed cost, a demand for fair treatment', 'A character bristles, shouts or confronts'),
  I('malicious-joy', 'Malicious joy', 'Competition', 'Pleasure at another’s downfall.', 'A detested rival defeated, gloating', 'A character relishes someone’s misfortune'),
  I('romantic-choice', 'Romantic partner choice', 'Mating', 'Assessing someone as a potential partner.', 'Courtship, comparing suitors, being impressed by qualities', 'A character weighs or woos a possible mate'),
  I('attraction', 'Sexual attraction', 'Mating', 'Physical attraction to another.', 'Being struck by someone’s body or presence', 'A character cannot take their eyes off someone'),
  I('long-love', 'Long-term love', 'Mating', 'Enduring pair-bond devotion.', 'Faithfulness across time, lifelong attachment', 'A character stays devoted through hardship or years'),
  I('desire', 'Desire', 'Mating', 'Sexual wanting and seeking of sexual opportunity.', 'Seduction, longing, pursuit of intimacy', 'A character acts mainly to satisfy sexual desire'),
  I('romantic-jealousy', 'Romantic jealousy', 'Mating', 'Fear of losing a partner to a rival, or of betrayal.', 'A rival, suspicion, deceit in love', 'A character guards, suspects or is crushed by a partner’s disloyalty'),
  I('sexual-jealousy', 'Sexual jealousy', 'Mating', 'Distress at a partner’s sexual infidelity.', 'Adultery discovered or feared', 'A character’s reaction centres on sexual betrayal'),
  I('sexual-disgust', 'Sexual disgust', 'Mating', 'Revulsion at unwanted or violating sexual contact.', 'Assault, unwanted advances', 'A character recoils from sexual violation'),
  R('affiliation', 'Affiliation', 'Cooperation', 'The wish to belong, be close to others and be accepted.', 'Seeking company, wanting to be included', 'Loneliness or exclusion is felt as a pain'),
  R('explanation', 'Explanation-seeking', 'Self', 'Wanting to understand why something happens, not merely that it does.', 'A character asks “why” and pursues causes', 'Theories, investigations or explanations are offered and weighed'),
  R('parental-protection', 'Parental protection', 'Kin', 'Guarding one’s children from harm.', 'A parent shields a child from danger', 'Risk is taken on for a child’s safety'),
  R('parental-investment', 'Parental investment', 'Kin', 'Giving time, resources and effort to raise a child.', 'Feeding, teaching, providing, saving for a child', 'A parent’s long effort is directed at a child’s future'),
  I('kin-disgust', 'Kin sexual disgust', 'Kin', 'Aversion to sex with close relatives.', 'Incest as a taboo or horror', 'A character is repelled by a family sexual relationship'),
  I('parental-care', 'Parental care', 'Kin', 'Protecting and nurturing one’s children.', 'A parent shielding, feeding or sacrificing for a child', 'A character puts a child’s needs first'),
  I('familial-love', 'Familial love', 'Kin', 'Affection and duty toward relatives.', 'Siblings, grandparents, family loyalty', 'A character acts for a family member’s sake'),
];
export const byId = (id: string) => ingredients.find(i => i.id === id);
export const inGroup = (g: Group) => ingredients.filter(i => i.group === g);
export const INTENSITY = ['', 'Present', 'Clear', 'Strong', 'Dominant'] as const;
export const FRAMEWORK_CITE = 'Dubourg, Thouzeau, Beuchot, Bonard, Boyer, Chevallier, Clasen, … & Baumard (2026). Carving Stories at Their Natural Joints. Psychological Review. doi:10.1037/rev0000648';
