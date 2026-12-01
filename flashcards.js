'use strict';
(() => {
  const T = window.Cadence,
    cards = [];
  function add(lesson, suffix, front, back, anchor = 'overview', abc) {
    cards.push({
      id: lesson.id + '/' + suffix,
      card: suffix,
      lesson: lesson.id,
      chapter: lesson.chapter,
      title: lesson.title,
      front,
      back,
      anchor,
      abc,
    });
  }
  for (const lesson of T.course.lessons) {
    add(
      lesson,
      'check',
      lesson.id === 'instruments'
        ? 'Name two orchestral double-reed instruments that mainly read treble clef.'
        : lesson.check.question,
      lesson.check.answer,
      'overview',
      lesson.id === 'analysing-a-passage' ? lesson.parts.find((part) => part.abc)?.abc : undefined,
    );
    lesson.parts.forEach((part, partIndex) => {
      if (part.check)
        add(
          lesson,
          'section-' + (partIndex + 1) + '-check',
          part.check.question,
          part.check.answer,
          'section-' + (partIndex + 1),
          part.abc,
        );
      if (!part.table) return;
      const rows = part.table.slice(1),
        anchor = 'section-' + (partIndex + 1);
      rows.forEach((row, rowIndex) => {
        const make = (front, back, field = 1) =>
          add(lesson, anchor + '-row-' + (rowIndex + 1) + '-field-' + field, front, back, anchor);
        const [name, value, third] = row;
        switch (lesson.id) {
          case 'note-values':
            make(
              'How long is a ' + name.toLowerCase() + ' in crotchet units?',
              third + ' crotchet units. Its American name is ' + value.toLowerCase() + '.',
            );
            break;
          case 'tones-and-accidentals':
            make('How many semitones above C4 is ' + name + '?', value + ' semitones.');
            break;
          case 'simple-and-compound-time':
            make(
              'In ' + name + ', how many main beats are in a bar and what is the beat unit?',
              value + ' beats. The beat unit is ' + third.toLowerCase() + '.',
            );
            break;
          case 'tuplets':
            make('What is the usual note-value ratio for a ' + name.toLowerCase() + '?', value);
            break;
          case 'four-clefs':
            make(
              'For ' + name + ', what is the reference pitch and which line identifies it?',
              value + ', on the ' + third.toLowerCase() + '.',
            );
            break;
          case 'transposing-instruments':
            make(
              'How do you convert written pitch to sounding pitch for ' + name + '?',
              third + '. A written C sounds ' + value + '.',
            );
            break;
          case 'key-signatures':
            make('Which major key and relative minor use ' + name + '?', value + ' and ' + third + '.');
            make(
              'What is the key signature of ' + value + ', and which minor key shares it?',
              name + '. The relative minor is ' + third + '.',
              2,
            );
            break;
          case 'major-scales':
            make('Spell the ascending scale of ' + name + '.', value);
            break;
          case 'minor-scales':
            ['natural', 'harmonic', 'melodic'].forEach((form, i) =>
              make(
                'Spell the ascending ' + form + ' form of ' + name + '.',
                row[i + 1] + (form === 'melodic' ? '. Descending, reverse the natural minor pitches.' : ''),
                i + 1,
              ),
            );
            break;
          case 'scale-degrees':
            make('What is the technical name of scale degree ' + name + ' in a major scale?', value + '.');
            break;
          case 'interval-quality': {
            const semitones = value.replace(/ semitones?$/, '');
            make(
              'How many semitones form a ' +
                (third === '—' ? 'perfect ' : 'major ') +
                name.toLowerCase() +
                '?',
              semitones +
                ' semitones.' +
                (third === '—' ? '' : ' The minor form has ' + third + ' semitones.'),
            );
            break;
          }
          case 'compound-intervals':
            make(
              'Add one octave to ' + name.toLowerCase() + '. What compound interval results?',
              value + '.',
            );
            break;
          case 'triads':
            make(
              'For a triad of ' +
                name.toLowerCase() +
                ' quality, how many semitones above the root are its third and fifth?',
              'Third — ' +
                value.replace(/ semitones?$/, '') +
                ' semitones. Fifth — ' +
                third.replace(/ semitones?$/, '') +
                ' semitones. Example — ' +
                row[3] +
                '.',
            );
            break;
          case 'chords-in-a-key':
            make('Spell the ' + name.replace(/ \d$/, '').toLowerCase() + ' triad in C major.', value);
            make(
              'Spell the ' + name.replace(/ \d$/, '').toLowerCase() + ' triad in A harmonic minor.',
              third,
              2,
            );
            break;
          case 'chord-inversions':
            make(
              'For ' + name.toLowerCase() + ', which chord member is in the bass and what labels are used?',
              value + '. Letter label — ' + third + '. Figured bass — ' + row[3] + '.',
            );
            break;
          case 'cadences':
            make(
              'Give the chord pattern for the ' + name.toLowerCase() + ' cadence.',
              value + '. C major example — ' + third + '.',
            );
            break;
          case 'instruments':
            if (partIndex === 0)
              make(
                'Which family does the ' +
                  value +
                  ' belong to, and how does it produce sound and usually read music?',
                name + '. ' + third,
              );
            else if (rows.findIndex((r) => r[0] === name) === rowIndex)
              make(
                'Give examples of percussion instruments with ' +
                  name.toLowerCase() +
                  ', and describe how they produce sound.',
                rows
                  .filter((r) => r[0] === name)
                  .map((r) => r[1])
                  .join(' '),
              );
            break;
          case 'voices-and-scores':
            if (name !== 'Lower voices')
              make(
                'Where does the ' + name.toLowerCase() + ' voice sit in the relative vocal registers?',
                value + '.',
              );
            break;
          case 'ornaments':
            make(
              'Describe the characteristic motion of this ornament — ' + name + '.',
              value.replace('without that stroke', 'without a diagonal stroke through its stem'),
            );
            break;
          case 'french-and-german':
            make(
              'In ' +
                (partIndex === 0 ? 'French' : 'German') +
                ' musical directions, what does “' +
                name +
                '” mean?',
              value + '.',
            );
            break;
          default:
            if (lesson.chapter === 'terms')
              make('What does “' + name + '” mean in a musical direction?', value + '.');
        }
      });
    });
  }
  const byId = new Map(cards.map((card) => [card.id, card]));
  function progress(records) {
    return new Map(
      T.study
        .compact(records)
        .filter((r) => r.action === 'recall')
        .map((r) => [r.lesson + '/' + r.card, r]),
    );
  }
  function deck(records, scope = 'all', mode = 'ready', today = T.daily.localDay()) {
    const saved = progress(records),
      relevant = cards.filter((card) => scope === 'all' || card.chapter === scope || card.lesson === scope),
      due = relevant.filter((card) => saved.has(card.id) && saved.get(card.id).due <= today),
      unseen = relevant.filter((card) => !saved.has(card.id)),
      again = relevant.filter((card) => saved.get(card.id)?.rating === 'again'),
      upcoming = relevant.map((card) => saved.get(card.id)?.due).filter((day) => day > today);
    due.sort((a, b) => saved.get(a.id).due - saved.get(b.id).due);
    again.sort((a, b) => saved.get(a.id).ended - saved.get(b.id).ended);
    const eligible =
      mode === 'all'
        ? relevant.sort(
            (a, b) =>
              Number(saved.has(a.id)) - Number(saved.has(b.id)) ||
              (saved.get(a.id)?.ended || 0) - (saved.get(b.id)?.ended || 0),
          )
        : mode === 'again'
          ? again
          : [...due, ...unseen];
    return {
      total: relevant.length,
      tried: relevant.length - unseen.length,
      due: due.length,
      unseen: unseen.length,
      again: again.length,
      next: upcoming.length ? Math.min(...upcoming) : null,
      eligible: eligible.length,
      cards: eligible.slice(0, 10),
    };
  }
  function review(records, card, rating, now = Date.now()) {
    if (!byId.has(card.id) || !['again', 'remembered'].includes(rating))
      throw Error('Invalid flashcard rating.');
    const event = T.study.event(records, card.lesson, 'recall', now),
      studyDay = T.daily.localDay(event.ended),
      previous = progress(records).get(card.id),
      early = previous?.step > 0 && previous.due > studyDay,
      step = rating === 'again' ? 0 : early ? previous.step : Math.min(5, (previous?.step || 0) + 1),
      due = rating === 'remembered' && early ? previous.due : studyDay + T.study.recallIntervals[step];
    return { ...event, card: card.card, rating, studyDay, step, due };
  }
  T.flashcards = { cards, byId, progress, deck, review };
})();
