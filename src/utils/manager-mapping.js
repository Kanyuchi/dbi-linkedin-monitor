const config = require('../config/config');

// LinkedIn URN to Name mappings (extracted from CSV filenames)
const urnMappings = {
  'ACoAAABsa3QBbvvUxKEyTozBPWuqcWQk6Gu8UDI': 'Sabine Rottmann',
  'ACoAAB7O-VgBOu1AKaWgHeP1KNZVrPlQkZDGee8': 'Dominik Bartz',
  'ACoAABGxeL0BAdrDnivadUxKyZP-zmnJ17Tl6jg': 'Börje Wichert',
  'ACoAABvfQAcBNYTmj-_2RoyH-x6TVppuyGeQMsM': 'Niklas Becker',
  'ACoAABwQGZQBj5zwqez0uF4eJYiqMB5aWCORQe8': 'Claudia Beckmann',
  'ACoAAC3nOWcBXVzKD-FZHdnMZCdeZ0KwHWmO1X0': 'Jan Tiemann',
  'ACoAAC61e68BsPdnjSknPFu0XJ2QabP_ChRGYhQ': 'Joyce Juppien',
  'ACoAACGGoSEBkYFJb9y9ziHve1kd_L4osv7G2pw': 'Rasmus C. Beck',
  'ACoAADUXOPkBrf5tPcu2dbUBhHRw60T5bNSXpak': 'Marc Oliver Hänig',
  'ACoAAEM4cjIBXo7InBxzedV3R59KZwQ_T0xqYsE': 'Tatenda Kondo',
  'ACoAAErwn1EBsl2T8ifm76HSs_eP2K3W10xqoNI': 'Klaus Wulfert'
};

// Generate name → manager_id mapping from config
const nameToManagerId = {};
config.LINKEDIN_PROFILES.forEach(profile => {
  nameToManagerId[profile.name] = profile.id;
});

// Generate URN → profile mapping
const urnToProfile = {};
Object.entries(urnMappings).forEach(([urn, name]) => {
  const profile = config.LINKEDIN_PROFILES.find(p => p.name === name);
  if (profile) {
    urnToProfile[urn] = profile;
  }
});

module.exports = {
  nameToManagerId,
  urnToProfile,
  urnMappings,
  getManagerId: (name) => nameToManagerId[name],
  getProfile: (urn) => urnToProfile[urn],
  getProfileName: (urn) => urnMappings[urn]
};
