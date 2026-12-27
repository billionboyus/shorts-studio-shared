/**
 * The reaction-line looks the render kit knows (channel-shorts/tools/render_cinevault.py,
 * COMMENT_LOOKS), for a channel's template. Keep the ids in step with that table.
 */
import type {ReactionLook} from '@/types';

export const REACTION_LOOKS: ReactionLook[] = [
  {id: 'cinevault', name: 'Cine Vault: heavy italic capitals'},
  {id: 'montserrat', name: 'Montserrat: upright heavy capitals'},
  {id: 'inter', name: 'Inter: upright bold capitals'},
  {id: 'bossclips', name: 'BossClips: slanted, chatty lowercase'},
  {id: 'popbuzzmemes', name: 'POPbuzz Memes: small Inter Bold'},
  {id: 'asd-headers', name: 'ASD Headers: Poppins SemiBold'},
];
