// 18 topics x 10 openings x 12 subjects = 2,160 synthetic training questions.
// No customer records or evaluation prompts are inputs. Template variants share
// wording and are unsuitable as independent validation or benchmark cases.
// The channel and metric names come from the two archives documented in
// tony-training.md via tony-vocabulary.py. Remaining phrases are authored here.
import { vocabulary as v } from '../src/tony-vocabulary.ts'

const topics = {
  reach: ['explain|how do I interpret|what affects|how can I measure|how do I check|what does the dashboard say about',
    [...v.reach, 'CTR', 'post views', 'unique viewers', 'views versus clicks', 'how many people see my status', 'ad visibility', 'the number of impressions', 'clicks per impression']],
  start: ['how do I|show me how to|where can I learn to|how can a beginner|I just joined and want to|what do I need to',
    'start as an affiliate|begin selling|earn my first commission|make money as an agent|get my first buyer|sell for the first time|start earning here|become a good affiliate|learn affiliate marketing|make my first sale|get started on Smart Cedi|earn from referrals'],
  improve: ['what can I change when|what should I try if|how do I fix it when|any advice because|what am I doing wrong if|why is it that',
    'people click but never buy|my sales keep dropping|my link gets ignored|my earnings are low|I barely sell anything|nobody clicks my posts|my promotions get no results|I get visits but no orders|buyers leave without buying|I am struggling to sell|I have zero sales|people view but never purchase'],
  rate: ['calculate|how do I find|what is|show me|work out|how can I check',
    'my conversion rate|my sales to clicks ratio|the percentage of visits that convert|my purchase rate|my conversion percentage|my click to sale rate|how many clicks convert to sales|the share of visitors who buy|my sales per hundred clicks|my conversion ratio|my conversions divided by clicks|the fraction of clicks that become orders'],
  funnel: ['explain|what should I know about|help me understand|walk me through|how do you define|tell me about',
    [...v.funnel, 'the sales funnel', 'clicks versus purchases', 'how visits become sales', 'what counts as a conversion', 'the customer journey', 'whether clicks earn money', 'how a buyer reaches checkout', 'the difference between a visit and a sale', 'whether I get paid per click']],
  channel: ['how should I promote on|how do I advertise on|how do I sell using|what works on|how do I reach students through|tips for marketing on',
    [...v.channel.filter(x => !['affiliate','organic','search','social','video'].includes(x)), 'WhatsApp status', 'campus noticeboards', 'social media', 'short videos']],
  audience: ['how do I identify|how do I choose|help me find|what is the best way to select|how can I recognise|show me how to target',
    [...v.audience.map(x => x + ' customers'), 'my target market', 'a niche', 'the right students', 'my ideal audience', 'potential buyers', 'prospects', 'a product for freshers', 'the right product for my class', 'students who need this', 'a suitable customer group']],
  measurement: ['explain|how do I use|teach me about|how do I interpret|what should I know about|how do I get started with',
    [...v.measurement, 'split testing', 'A B tests', 'campaign comparisons', 'tracking traffic sources', 'testing two captions', 'measuring post performance', 'comparing promotion results']],
  objections: ['what do I say when|how should I respond if|what should I do when|how do I handle it if|help me respond when|how should I reply if',
    'they say it costs too much|someone thinks it is a scam|a student cannot afford it|a buyer rejects my offer|they say no|the customer doubts me|someone asks why it is expensive|a buyer wants proof|a student says the price is high|they do not trust my link|the buyer objects to the price|someone says it is too costly'],
  weekly: ['suggest|help me organise|put together|give me|design|can you make',
    'a weekly schedule|a promotion calendar|a seven day routine|my plan for today|a daily marketing routine|a timetable for selling|a week of activities|a campaign schedule|a study friendly routine|my selling plan for this week|a daily checklist|a plan for the next 7 days'],
  caption: ['write|draft|compose|give me an example of|help me create|can you suggest',
    'a WhatsApp status|a product caption|a promotional message|a short sales pitch|an Instagram caption|a post for students|a sample advertisement|a product introduction|a campus sales post|a catchy headline|a social media caption|a short ad'],
  ethics: ['is it okay to|should I|am I allowed to|is it ethical to|can agents|what happens if I',
    'promise guaranteed results|send unsolicited messages|spam student groups|post without permission|hide my commission|use fake testimonials|buy through my own link|pretend I bought it|message strangers in bulk|share in group chats|make up reviews|disclose my affiliate relationship'],
  reminder: ['how do I|when should I|is it time to|help me|how can I politely|what is the best way to',
    'follow up with a lead|remind an interested buyer|message someone again|check back after no reply|send a gentle reminder|follow up without pressure|contact a prospect again|reply after being left on read|nudge a potential customer|send a second message|ask again after silence|write a follow up'],
  task: ['show me how to|where can I|help me|how do I|how can agents|what button lets me',
    'add a task|mark my task complete|create a new task|reopen a task|finish a task|mark an activity done|add a follow up|use the Plan tab|record a new task|save a task|check off a task|set up a task'],
  missing: ['what do I do if|how do I report that|why is it that|who can help when|please check why|what could be wrong if',
    'a sale is missing|my commission never appeared|a paid order is not credited|the purchase is not showing|my referral sale is missing|a customer bought but I earned nothing|my confirmed order is absent|the sale was not tracked|a buyer paid but I see nothing|my commission is missing|an order is not reflected|my sale has not appeared'],
  goal: ['how can I estimate|help me calculate|how do I work out|how can I plan for|what determines|can you estimate',
    'the sales needed for GHS 100|my earnings per sale|my income target|how much I could earn|my monthly sales goal|future commission income|the orders needed to reach my goal|my potential earnings|how many sales I need|my commission per product|a realistic income goal|weekly earning potential'],
  delivery: ['a buyer|my customer|a student|my friend|a classmate|someone who ordered',
    'paid but got no download|lost the receipt|cannot open the ebook after payment|never received the file|needs the download link again|paid but got no email|cannot access the purchase|lost the download link|did not get the product|paid but the link never came|cannot find the receipt|needs help downloading the order'],
  mapping: ['explain|who can help with|how do I check|what do I do about|where do I find|help me understand',
    'Payhip mapping|a missing affiliate URL|an unmapped product|attribution awaiting setup|the Payhip affiliate key|Payhip product setup|my Payhip affiliate link|pending mapping|a product without mapping|linking Payhip to Smart Cedi|a product tracking warning|affiliate URL mapping'],
}

// Include brief mobile questions with the same subject and a different syntax.
const mobile = {
  reach: 'what about|how to track|meaning of|more info on',
  start: 'how to|teach me to|I want to|steps to',
  improve: 'help me here|what now when|why do you think|any ideas if',
  rate: 'formula for|help with|what about|need to know',
  funnel: 'what about|meaning of|need help understanding|I am confused about',
  channel: 'post on|best strategy for|selling via|promoting through',
  audience: 'tips to find|how to pick|need help choosing|where to look for',
  measurement: 'tips on|what about|help with|basics of',
  objections: 'reply when|response if|what if|any tips when',
  weekly: 'need|help with|show me|ideas for',
  caption: 'need|help with|show me|ideas for',
  ethics: 'can I|is it fine to|is it wrong to|any rules if I',
  reminder: 'tips to|how to|can I|want to',
  task: 'how to|steps to|need to|where to',
  missing: 'help me here|what now when|why do you think|any ideas if',
  goal: 'what about|help with|tips on|need to know',
  delivery: 'a colleague|a course mate|a fresher|my buyer',
  mapping: 'help with|what about|need details on|any tips on',
}
const split = values => Array.isArray(values) ? values : values.split('|')
export const trainingRows = Object.entries(topics).flatMap(([label, [heads, tails]]) =>
  split(heads + '|' + mobile[label]).flatMap(head => split(tails).map(tail => ({label, text: head + ' ' + tail}))))
if (new Set(trainingRows.map(x => x.text)).size !== trainingRows.length) throw Error('Duplicate training question')
if (trainingRows.length !== 2160) throw Error('Review training counts after changes to vocabulary')
