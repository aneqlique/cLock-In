import type { Outfit } from '@/lib/character';
import type { CharacterKind } from '@/lib/types';

type Pictures = {
  still: number;
  /** The two arm positions of a wave */
  wave: [number, number];
};

/** All pictures are 640 × 808, with the feet in the same place. */
export const RATIO = 808 / 640;
export const PICTURES: Record<CharacterKind, Record<Outfit, Pictures>> = {
  boy: {
    school: { still: require('../../../assets/character/school.webp'), wave: [require('../../../assets/character/school-hi1.webp'), require('../../../assets/character/school-hi2.webp')] },
    work: { still: require('../../../assets/character/work.webp'), wave: [require('../../../assets/character/work-hi1.webp'), require('../../../assets/character/work-hi2.webp')] },
    self: { still: require('../../../assets/character/self.webp'), wave: [require('../../../assets/character/self-hi1.webp'), require('../../../assets/character/self-hi2.webp')] },
    house: { still: require('../../../assets/character/house.webp'), wave: [require('../../../assets/character/house-hi1.webp'), require('../../../assets/character/house-hi2.webp')] },
    gym: { still: require('../../../assets/character/gym.webp'), wave: [require('../../../assets/character/gym-hi1.webp'), require('../../../assets/character/gym-hi2.webp')] },
    reading: { still: require('../../../assets/character/reading.webp'), wave: [require('../../../assets/character/reading-hi1.webp'), require('../../../assets/character/reading-hi2.webp')] },
    coding: { still: require('../../../assets/character/coding.webp'), wave: [require('../../../assets/character/coding-hi1.webp'), require('../../../assets/character/coding-hi2.webp')] },
    art: { still: require('../../../assets/character/art.webp'), wave: [require('../../../assets/character/art-hi1.webp'), require('../../../assets/character/art-hi2.webp')] },
    music: { still: require('../../../assets/character/music.webp'), wave: [require('../../../assets/character/music-hi1.webp'), require('../../../assets/character/music-hi2.webp')] },
    food: { still: require('../../../assets/character/food.webp'), wave: [require('../../../assets/character/food-hi1.webp'), require('../../../assets/character/food-hi2.webp')] },
    errands: { still: require('../../../assets/character/errands.webp'), wave: [require('../../../assets/character/errands-hi1.webp'), require('../../../assets/character/errands-hi2.webp')] },
    friends: { still: require('../../../assets/character/friends.webp'), wave: [require('../../../assets/character/friends-hi1.webp'), require('../../../assets/character/friends-hi2.webp')] },
    family: { still: require('../../../assets/character/family.webp'), wave: [require('../../../assets/character/family-hi1.webp'), require('../../../assets/character/family-hi2.webp')] },
    travel: { still: require('../../../assets/character/travel.webp'), wave: [require('../../../assets/character/travel-hi1.webp'), require('../../../assets/character/travel-hi2.webp')] },
    gaming: { still: require('../../../assets/character/gaming.webp'), wave: [require('../../../assets/character/gaming-hi1.webp'), require('../../../assets/character/gaming-hi2.webp')] },
    free: { still: require('../../../assets/character/free.webp'), wave: [require('../../../assets/character/free-hi1.webp'), require('../../../assets/character/free-hi2.webp')] },
    night: { still: require('../../../assets/character/night.webp'), wave: [require('../../../assets/character/night-hi1.webp'), require('../../../assets/character/night-hi2.webp')] },
    party: { still: require('../../../assets/character/party.webp'), wave: [require('../../../assets/character/party-hi1.webp'), require('../../../assets/character/party-hi2.webp')] },
  },
  girl: {
    school: { still: require('../../../assets/character/girl/school.webp'), wave: [require('../../../assets/character/girl/school-hi1.webp'), require('../../../assets/character/girl/school-hi2.webp')] },
    work: { still: require('../../../assets/character/girl/work.webp'), wave: [require('../../../assets/character/girl/work-hi1.webp'), require('../../../assets/character/girl/work-hi2.webp')] },
    self: { still: require('../../../assets/character/girl/self.webp'), wave: [require('../../../assets/character/girl/self-hi1.webp'), require('../../../assets/character/girl/self-hi2.webp')] },
    house: { still: require('../../../assets/character/girl/house.webp'), wave: [require('../../../assets/character/girl/house-hi1.webp'), require('../../../assets/character/girl/house-hi2.webp')] },
    gym: { still: require('../../../assets/character/girl/gym.webp'), wave: [require('../../../assets/character/girl/gym-hi1.webp'), require('../../../assets/character/girl/gym-hi2.webp')] },
    reading: { still: require('../../../assets/character/girl/reading.webp'), wave: [require('../../../assets/character/girl/reading-hi1.webp'), require('../../../assets/character/girl/reading-hi2.webp')] },
    coding: { still: require('../../../assets/character/girl/coding.webp'), wave: [require('../../../assets/character/girl/coding-hi1.webp'), require('../../../assets/character/girl/coding-hi2.webp')] },
    art: { still: require('../../../assets/character/girl/art.webp'), wave: [require('../../../assets/character/girl/art-hi1.webp'), require('../../../assets/character/girl/art-hi2.webp')] },
    music: { still: require('../../../assets/character/girl/music.webp'), wave: [require('../../../assets/character/girl/music-hi1.webp'), require('../../../assets/character/girl/music-hi2.webp')] },
    food: { still: require('../../../assets/character/girl/food.webp'), wave: [require('../../../assets/character/girl/food-hi1.webp'), require('../../../assets/character/girl/food-hi2.webp')] },
    errands: { still: require('../../../assets/character/girl/errands.webp'), wave: [require('../../../assets/character/girl/errands-hi1.webp'), require('../../../assets/character/girl/errands-hi2.webp')] },
    friends: { still: require('../../../assets/character/girl/friends.webp'), wave: [require('../../../assets/character/girl/friends-hi1.webp'), require('../../../assets/character/girl/friends-hi2.webp')] },
    family: { still: require('../../../assets/character/girl/family.webp'), wave: [require('../../../assets/character/girl/family-hi1.webp'), require('../../../assets/character/girl/family-hi2.webp')] },
    travel: { still: require('../../../assets/character/girl/travel.webp'), wave: [require('../../../assets/character/girl/travel-hi1.webp'), require('../../../assets/character/girl/travel-hi2.webp')] },
    gaming: { still: require('../../../assets/character/girl/gaming.webp'), wave: [require('../../../assets/character/girl/gaming-hi1.webp'), require('../../../assets/character/girl/gaming-hi2.webp')] },
    free: { still: require('../../../assets/character/girl/free.webp'), wave: [require('../../../assets/character/girl/free-hi1.webp'), require('../../../assets/character/girl/free-hi2.webp')] },
    night: { still: require('../../../assets/character/girl/night.webp'), wave: [require('../../../assets/character/girl/night-hi1.webp'), require('../../../assets/character/girl/night-hi2.webp')] },
    party: { still: require('../../../assets/character/girl/party.webp'), wave: [require('../../../assets/character/girl/party-hi1.webp'), require('../../../assets/character/girl/party-hi2.webp')] },
  },
};
