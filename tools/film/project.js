// Words, colours and pictures of the presentation. Facts come from the code of this repository.
const HEAD = 'M139.8,222L90.6,181.3L152.9,195zM178.6,166.5L158.5,106L204.1,150.6zM241,140L256,78L271,140zM307.9,150.6L353.5,106L333.4,166.5zM359.1,195L421.4,181.3L372.2,222zM150,262L150.1,256.8L150.5,251.6L151.1,246.4L152,241.3L153.2,236.2L154.6,231.2L156.2,226.3L158.1,221.4L160.2,216.7L162.5,212L165.1,207.5L167.9,203.1L170.9,198.9L174.1,194.8L177.5,190.8L181,187L184.8,183.5L188.8,180.1L192.9,176.9L197.1,173.9L201.5,171.1L206,168.5L210.7,166.2L215.4,164.1L220.3,162.2L225.2,160.6L230.2,159.2L235.3,158L240.4,157.1L245.6,156.5L250.8,156.1L256,156L261.2,156.1L266.4,156.5L271.6,157.1L276.7,158L281.8,159.2L286.8,160.6L291.7,162.2L296.6,164.1L301.3,166.2L306,168.5L310.5,171.1L314.9,173.9L319.1,176.9L323.2,180.1L327.2,183.5L331,187L334.5,190.8L337.9,194.8L341.1,198.9L344.1,203.1L346.9,207.5L349.5,212L351.8,216.7L353.9,221.4L355.8,226.3L357.4,231.2L358.8,236.2L360,241.3L360.9,246.4L361.5,251.6L361.9,256.8L362,262L362,344L318,418L282,418L282,314L334,280L334,250L178,250L178,280L230,314L230,418L194,418L150,344z';
export default {
  name: 'Colossus',
  promise: 'A little more than last time.',
  support: 'A calm workout log that remembers every set,<br>works out the plates and times your rest.',
  facts: 'Based on openGym. Free and open source.',

  // Blue is what you lift next. Green is what you have done.
  a: '#1F8FFF', b: '#30D158',
  aOnLight: '#0B6BD0', bOnLight: '#14803A',

  mark: `<svg viewBox="66 58 380 380"><path fill="#1F8FFF" d="${HEAD}"/></svg>`,
  icon: `<svg viewBox="0 0 512 512"><rect width="512" height="512" rx="116" fill="#1F8FFF"/><path fill="#fff" d="${HEAD}"/></svg>`,

  // Top set of each week in the sample profile, as the app's own chart shows it.
  climb: [60, 62.5, 62.5, 65, 65, 57.5, 67.5, 70, 70, 72.5, 72.5, 75],
  statement: ['No account.', 'No cloud.', 'Just lift.'],

  // The README loop, as [from, to] in seconds of the film.
  loop: [[0.95, 3.1], [5.75, 8.35], [9.1, 11.9]],
};
