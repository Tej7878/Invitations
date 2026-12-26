export const names = ['Sufi Night', 'Mandap Muhrat', 'Sangeet Sandhya', 'Jaan']
export const types = ['None', 'સર્વો', 'સજોડે', 'આપશ્રી']
export const roles = ['Common', 'Guest name', 'Invitation']
export const events = ['Always', 'Saab', ...names]
export const headers = ['Name', 'Phone', 'Place', 'Saab', ...names]

export const gaam = g => ['gaam', 'gam', 'ગામ'].includes((g.place || '').trim().toLowerCase())
export const effective = (g, i) => (gaam(g) ? types[1] : g.flags[i])

const lex = new Map(
  `rahul રાહુલ
sharma શર્મા
priya પ્રિયા
patel પટેલ
amit અમિત
shah શાહ
neha નેહા
mehta મહેતા
jay જય
vora વોરા
riya રિયા
desai દેસાઈ
kunal કુણાલ
sorathiya સોરઠિયા
sorathia સોરઠિયા
diya દિયા
joshi જોશી
mihir મિહિર
trivedi ત્રિવેદી
nisha નિશા
parmar પરમાર
krushi કૃષિ
darshil દર્શિલ
sonani સોનાણી
vaghani વાઘાણી
kakadiya કાકડિયા
kakadia કાકડિયા
sahil સાહિલ
rushi ઋષિ
rishi ઋષિ
mahesh મહેશ
ramji રામજી
lajvi લાજવી
ranjan રંજન
meghna મેઘના
jignesh જિગ્નેશ
sanjay સંજય
bhavesh ભાવેશ
kalpesh કલ્પેશ
hasmukh હસમુખ
pravin પ્રવીણ
praveen પ્રવીણ
nanjibhai નાનજીભાઈ
nanji નાનજી
jairam જૈરામ
jayram જયરામ
jaysukh જયસુખ
mathur મથુર
jagdish જગદીશ
ashok અશોક
ranchhod રણછોડ
manu મનુ
chhagan છગન
gobar ગોબર
dhruvi ધ્રુવી
dhruv ધ્રુવ
vishv વિશ્વ
vishva વિશ્વ
jahi જાહી
krishna કૃષ્ણ
krunal કૃણાલ
kishor કિશોર
kishore કિશોર
naresh નરેશ
ramesh રમેશ
suresh સુરેશ
dinesh દિનેશ
mukesh મુકેશ
hitesh હિતેશ
paresh પરેશ
rajesh રાજેશ
rakesh રાકેશ
raju રાજુ
kiran કિરણ
chetan ચેતન
kajal કાજલ
pooja પૂજા
puja પૂજા
parth પાર્થ
yash યશ
harsh હર્ષ
harshad હર્ષદ
sneha સ્નેહા
anil અનિલ
sunil સુનીલ
kamlesh કમલેશ
alpesh અલ્પેશ
nilesh નિલેશ
haresh હરેશ
bharat ભરત
dipak દીપક
deepak દીપક
vijay વિજય
vishal વિશાલ
manish મનીષ
manoj મનોજ
ram રામ
shyam શ્યામ
arjun અર્જુન
karan કરણ
jayesh જયેશ
jatin જતિન
nita નીતા
geeta ગીતા
gita ગીતા
ravi રવિ
mehul મેહુલ
dev દેવ
devansh દેવાંશ
priyanka પ્રિયંકા
isha ઈશા
aarti આરતી
piyush પીયૂષ
mistry મિસ્ત્રી
prajapati પ્રજાપતિ
gohil ગોહિલ
rathod રાઠોડ
chauhan ચૌહાણ
solanki સોલંકી
bhatt ભટ્ટ
pandya પંડ્યા
dave દવે
vyas વ્યાસ
modi મોદી
gandhi ગાંધી
savani સવાણી
dholakiya ધોળકિયા
kathiriya કથીરિયા
moradiya મોરડિયા
dobariya ડોબરિયા
vekariya વેકરિયા
vasoya વસોયા
patil પાટીલ
thakkar ઠક્કર
shree શ્રી
shri શ્રી
bhai ભાઈ
ben બેન
kumar કુમાર
and અને
family પરિવાર
mr શ્રી
mrs શ્રીમતી
dr ડૉ`
    .split('\n')
    .map(x => x.split(' '))
)

const sounds = {
  chh: 'છ', kh: 'ખ', gh: 'ઘ', ch: 'ચ', jh: 'ઝ', th: 'થ', dh: 'ધ', ph: 'ફ', bh: 'ભ', sh: 'શ',
  gn: 'જ્ઞ', gy: 'જ્ઞ', ksh: 'ક્ષ', k: 'ક', g: 'ગ', c: 'ક', j: 'જ', t: 'ત', d: 'દ', n: 'ન',
  p: 'પ', b: 'બ', m: 'મ', y: 'ય', r: 'ર', l: 'લ', v: 'વ', w: 'વ', s: 'સ', h: 'હ', f: 'ફ',
  z: 'ઝ', x: 'ક્સ', q: 'ક'
}

const vowels = {
  aa: ['આ', 'ા'], ee: ['ઈ', 'ી'], oo: ['ઊ', 'ૂ'], ai: ['ઐ', 'ૈ'], au: ['ઔ', 'ૌ'],
  ei: ['એ', 'ે'], a: ['અ', ''], e: ['એ', 'ે'], i: ['ઇ', 'િ'], o: ['ઓ', 'ો'], u: ['ઉ', 'ુ']
}

function word(s) {
  s = s.toLowerCase()
  if (lex.has(s)) return lex.get(s)
  for (const suffix of ['bhai', 'ben', 'kumar']) {
    if (s.endsWith(suffix)) return word(s.slice(0, -suffix.length)) + lex.get(suffix)
  }
  let result = ''
  let con = false
  while (s) {
    const key = [s.slice(0, 3), s.slice(0, 2), s[0]].find(k => sounds[k] || vowels[k])
    s = s.slice(key.length)
    if (vowels[key]) {
      result += con ? (key === 'a' && !s ? 'ા' : key === 'i' && !s ? 'ી' : vowels[key][1]) : vowels[key][0]
      con = false
    } else {
      const nasal = (key === 'n' || key === 'm') && /[ક-હા-ૌ]/.test(result.slice(-1)) && /^[kgcjtdpb]/.test(s)
      result += nasal ? 'ં' : (con ? '્' : '') + sounds[key]
      con = !nasal
    }
  }
  return result
}

export const convert = name => name.replace(/[a-z]+/gi, word)
export const printed = g => g.gu?.trim() || convert(g.name)
export const reviewed = g => g.checked === true || (g.checked === undefined && !/[a-z]/i.test(g.name))

export function plan(docs, g) {
  const guestLang = g.pdfLang || 'gujarati'
  return docs
    .filter(d => !d.lang || d.lang === 'both' || d.lang === guestLang)
    .flatMap(d => {
      const value =
        d.event === 'Saab'
          ? g.count > 0
            ? String(g.count)
            : 'None'
          : d.event === 'Always'
            ? ''
            : effective(g, names.indexOf(d.event))
      if (value === 'None') return []
      const guestText = guestLang === 'english' ? g.name : printed(g)
      const inviteText =
        guestLang === 'english'
          ? ({ 'સર્વો': 'Sarvo', 'સજોડે': 'Sajode', 'આપશ્રી': 'Apshri' }[value] || value)
          : value
      return [{ ...d, text: d.role === 'Guest name' ? guestText : d.role === 'Invitation' ? inviteText : '' }]
    })
}

export const makeDoc = (file, title, event = 'Always', role = 'Common', count = 1, lang = 'both') => ({
  file,
  title,
  event,
  role,
  count,
  lang,
  page: 1,
  x: 50,
  y: role === 'Guest name' ? 46 : 75,
  size: role === 'Guest name' ? 22 : 18
})

export const initialState = () => ({
  rev: 0,
  docs: ['Front 1', 'Front 2', 'Saab', ...names, 'Last'].map((t, i) =>
    makeDoc(
      `sample${i}.pdf`,
      t,
      i >= 2 && i <= 6 ? t : 'Always',
      i === 0 ? 'Guest name' : i >= 2 && i <= 6 ? 'Invitation' : 'Common'
    )
  ),
  guests: [
    ['Rahul Sharma', 'Surat', 3, 2, 1, 0, 2],
    ['પ્રિયા પટેલ', 'Gaam', 0, 0, 0, 0, 0],
    ['Amit Shah', 'ગામ', 4, 0, 0, 0, 0]
  ].map(([name, place, count, ...f], i) => ({
    name,
    place,
    count,
    phone: '91000000000' + (i + 1),
    flags: f.map(x => types[x])
  }))
})

export function record(name, phone, place, count, flags) {
  name = name.trim()
  phone = phone.replace(/[+ ()-]/g, '')
  if (/^\d{10}$/.test(phone)) phone = '91' + phone
  place = (place || '').trim()
  count = String(count ?? '').trim()
  if (!name || !/^91\d{10}$/.test(phone) || !/^\d{0,5}$/.test(count)) {
    throw new Error('Use a name, 10-digit or 91+10-digit phone, and a whole Saab count from 0 to 99999.')
  }
  return {
    name,
    phone,
    place,
    count: Number(count),
    flags: flags.map(v => {
      const t =
        {
          none: 'None',
          no: 'None',
          '': 'None',
          sarvo: 'સર્વો',
          family: 'સર્વો',
          sajode: 'સજોડે',
          couple: 'સજોડે',
          apshri: 'આપશ્રી',
          aapshri: 'આપશ્રી'
        }[v.trim().toLowerCase()] || v.trim()
      if (!types.includes(t)) throw new Error('Use None, સર્વો, સજોડે or આપશ્રી.')
      return t
    })
  }
}

export function parseCSV(s) {
  const rows = []
  let r = []
  let field = ''
  let q = false
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (c === '"') {
      if (q && s[i + 1] === '"') {
        field += '"'
        i++
      } else q = !q
    } else if (c === ',' && !q) {
      r.push(field)
      field = ''
    } else if ((c === '\n' || c === '\r') && !q) {
      if (c === '\r' && s[i + 1] === '\n') i++
      r.push(field)
      rows.push(r)
      r = []
      field = ''
    } else field += c
  }
  if (r.length || field) {
    r.push(field)
    rows.push(r)
  }
  if (q) throw new Error('Unclosed quote in CSV.')
  return rows
}

export function guestPdfFilename(g) {
  const safeName = (g?.name || '').replace(/[^\p{L}\p{M}\p{N}]+/gu, '_').replace(/^_+|_+$/g, '').slice(0, 60) || 'guest'
  return `${safeName}.pdf`
}

export function formatCaption(template, g) {
  const invited = []
  if (g.count > 0) invited.push(`Saab (${g.count})`)
  names.forEach((n, idx) => {
    const val = effective(g, idx)
    if (val !== 'None') invited.push(`${n} (${val})`)
  })
  const map = {
    '{name}': g.name,
    '{gu_name}': printed(g),
    '{place}': g.place || '',
    '{saab}': g.count > 0 ? String(g.count) : '0',
    '{sufi}': effective(g, 0),
    '{mandap}': effective(g, 1),
    '{sangeet}': effective(g, 2),
    '{jaan}': effective(g, 3),
    '{events}': invited.length ? invited.join(', ') : 'Wedding Invitation'
  }
  let out = template || ''
  for (const [k, v] of Object.entries(map)) {
    out = out.replaceAll(k, v)
  }
  return out
}
