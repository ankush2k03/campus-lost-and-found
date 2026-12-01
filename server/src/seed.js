import bcrypt from 'bcryptjs';
import { connectDB } from './config/db.js';
import { Claim } from './models/Claim.js';
import { Item } from './models/Item.js';
import { User } from './models/User.js';
import { getSerialLast4, hashSerialOrImei } from './utils/crypto.js';

export async function seedDatabaseIfEmpty() {
  const userCount = await User.countDocuments();
  if (userCount > 0) return;

  const [studentHash, finderHash, securityHash] = await Promise.all([
    bcrypt.hash('Student@123', 10),
    bcrypt.hash('Student@123', 10),
    bcrypt.hash('Security@123', 10)
  ]);

  const [student, finder, security] = await User.create([
    {
      name: 'Aarav Mehta',
      email: 'student@college.edu',
      studentId: 'CS2026-041',
      passwordHash: studentHash,
      role: 'student',
      isEmailVerified: true
    },
    {
      name: 'Priya Nair',
      email: 'priya@college.edu',
      studentId: 'EC2026-118',
      passwordHash: finderHash,
      role: 'student',
      isEmailVerified: true
    },
    {
      name: 'Campus Security Desk',
      email: 'security@college.edu',
      studentId: 'SEC-001',
      passwordHash: securityHash,
      role: 'security_staff',
      isEmailVerified: true
    }
  ]);

  const sampleItems = await Item.create([
    {
      type: 'lost',
      title: 'Apple MacBook Air M2 (Midnight)',
      description:
        'Left inside a charcoal padded sleeve near the 2nd-floor quiet study tables after 4 PM lab prep.',
      category: 'electronics',
      brandModel: 'Apple MacBook Air M2 13"',
      campusLocation: { building: 'Main Library', areaDetail: '2nd Floor Quiet Zone' },
      dateTimeLostOrFound: new Date(Date.now() - 18 * 60 * 60 * 1000),
      status: 'open',
      postedBy: student._id,
      ownerEvidence: {
        identificationMarks: [
          'Small scuff on bottom-left corner',
          'Geometric mountain sticker on charger brick'
        ],
        serialOrImeiHash: hashSerialOrImei('C02ZK123MD6R'),
        serialLast4: getSerialLast4('C02ZK123MD6R')
      }
    },
    {
      type: 'found',
      title: 'Sony WH-1000XM5 Wireless Headphones',
      description:
        'Found in a hard-shell black zip case left on a bench outside the auditorium.',
      category: 'electronics',
      brandModel: 'Sony WH-1000XM5',
      campusLocation: { building: 'Engineering Block', areaDetail: 'Ground Floor Atrium Bench' },
      dateTimeLostOrFound: new Date(Date.now() - 8 * 60 * 60 * 1000),
      status: 'open',
      postedBy: finder._id,
      verificationPrompt:
        'What color is the USB-C cable inside the pouch, and what initials are written on the inner mesh?',
      finderVerification: {
        hiddenIdentificationNotes: 'Orange braided cable inside, initials P.N. in silver marker',
        observedSerialHash: hashSerialOrImei('SN-5592-XM5-8841'),
        observedSerialLast4: getSerialLast4('SN-5592-XM5-8841')
      }
    },
    {
      type: 'found',
      title: 'Blue Leather Cardholder & Hostel Keychain',
      description:
        'Turned in to the Campus Security Desk after being found near the cafeteria billing counter.',
      category: 'wallets_bags',
      brandModel: 'Fossil Slim Cardholder',
      campusLocation: {
        building: 'Student Center / Cafeteria',
        areaDetail: 'Main Dining Counter'
      },
      dateTimeLostOrFound: new Date(Date.now() - 36 * 60 * 60 * 1000),
      status: 'handed_to_security',
      postedBy: security._id,
      verificationPrompt:
        'Name two cards inside the wallet or describe the metal keychain charm.',
      finderVerification: {
        hiddenIdentificationNotes: 'Contains library pass, metro card, and brass compass charm'
      },
      securityCustody: {
        inCustody: true,
        custodyTagNumber: 'SEC-2026-104',
        deskLocation: 'Main Gate Security Room A',
        receivedBy: security._id,
        receivedAt: new Date(Date.now() - 30 * 60 * 60 * 1000)
      }
    },
    {
      type: 'lost',
      title: 'Texas Instruments TI-84 Plus CE Calculator',
      description:
        'Misplaced after Engineering Mathematics midterm exam in Room 302.',
      category: 'electronics',
      brandModel: 'TI-84 Plus CE Black',
      campusLocation: { building: 'Science Block', areaDetail: 'Lecture Hall 302' },
      dateTimeLostOrFound: new Date(Date.now() - 48 * 60 * 60 * 1000),
      status: 'open',
      postedBy: finder._id,
      ownerEvidence: {
        identificationMarks: ['Yellow highlight dot on slide cover', 'Name taped inside battery door'],
        serialOrImeiHash: hashSerialOrImei('TI84-992011'),
        serialLast4: getSerialLast4('TI84-992011')
      }
    }
  ]);

  await Claim.create({
    itemId: sampleItems[1]._id,
    claimantId: student._id,
    evidence: {
      verificationAnswer: 'Orange braided cable and initials P.N. inside the mesh pocket',
      identificationMarks: ['Light scratch on left earcup'],
      serialLast4Provided: '8841',
      serialMatchStatus: 'exact_match',
      notes: 'Happy to show my Amazon order invoice at pickup.'
    },
    status: 'pending'
  });

  console.log('Seeded demo campus users, lost/found items, and sample claim.');
}

// Allow running directly: node src/seed.js
if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}`) {
  connectDB()
    .then(() => seedDatabaseIfEmpty())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
