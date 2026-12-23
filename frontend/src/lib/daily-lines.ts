// The line to train by and the training tip on Profile: one of each a day, the same all day.
// English only (Profile leaves the cards out in other languages). Every tip names the study it is
// from and says no more than the study does; a line with `by` is quoted word for word.
export interface Quote { text: string; by?: string }
export interface Tip { text: string; source: string; url: string }

export const QUOTES: Quote[] = [
  { text: 'It is a disgrace to grow old through sheer carelessness before seeing what manner of man you may become by developing your bodily strength and beauty to their highest limit.', by: 'Socrates, in Xenophon’s Memorabilia' },
  { text: 'The bar does not care how you feel. Lift it anyway.' },
  { text: 'You will not always be motivated. Be on time instead.' },
  { text: 'One more rep than last time is all it has ever taken.' },
  { text: 'Strong is built on the days you nearly stayed home.' },
  { text: 'Nobody carved a colossus in one afternoon.' },
  { text: 'Small plates add up to big ones.' },
  { text: 'The warm-up is the hardest set. Start it.' },
  { text: 'Slow progress still beats the best excuse.' },
  { text: 'Your last workout set the mark. Go and move it.' },
  { text: 'Rest is part of the work. Skipping is not.' },
]

const pubmed = (id: number): string => 'https://pubmed.ncbi.nlm.nih.gov/' + id + '/'
export const TIPS: Tip[] = [
  { text: 'About 1.6 g of protein per kg of body weight a day is enough for most lifters. Beyond that, extra protein added no more muscle.', source: 'Morton et al., 2018', url: pubmed(28698222) },
  { text: 'You don’t have to grind every set to failure. Stopping short built about as much strength and muscle.', source: 'Grgic et al., 2022', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9068575/' },
  { text: 'Light and heavy sets can build similar muscle. For a bigger one-rep max, go heavy.', source: 'Schoenfeld et al., 2017', url: pubmed(28834797) },
  { text: 'Training a muscle twice a week built more of it than training it once.', source: 'Schoenfeld et al., 2016', url: pubmed(27102172) },
  { text: 'Resting longer than a minute between sets may give you slightly more growth.', source: 'Meta-analysis, 2024', url: pubmed(39205815) },
  { text: 'One night without sleep cut muscle building by about 18% in a small study. Sleep counts as training.', source: 'Lamon et al., 2021', url: pubmed(33400856) },
  { text: 'Busy month? Young adults kept their muscle for 32 weeks on a third of their usual training.', source: 'Bickel et al., 2011', url: pubmed(21131862) },
  { text: 'Creatine is well studied and safe for healthy people. Once your stores are full, 3 to 5 g a day keeps them there.', source: 'Kreider et al., 2017', url: pubmed(28615996) },
]

/** The entry for a day: the next one each day, round and round. */
export function ofDay<T>(list: T[], iso: string): T {
  const day = Math.floor(Date.parse(iso + 'T12:00:00Z') / 86400000)
  return list[((day % list.length) + list.length) % list.length]!
}
