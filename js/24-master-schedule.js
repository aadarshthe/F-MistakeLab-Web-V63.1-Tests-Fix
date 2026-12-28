// Batch 3 uses the supplied date and complete text of each subject/day block.
const Master36 = Object.fromEntries(PNP35.topics.map(t=>[t.id,{title:t.title,date:t.date}]));
