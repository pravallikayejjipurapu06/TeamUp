const User = require('../models/User');
const Project = require('../models/Project');
const Team = require('../models/Team');
const Invitation = require('../models/Invitation');
const JoinRequest = require('../models/JoinRequest');
const Task = require('../models/Task');
const Message = require('../models/Message');
const Report = require('../models/Report');

/**
 * Populate all 8 MongoDB collections with rich realistic sample data.
 * Safe to run on an empty database or with reset=true to wipe and re-seed.
 */
const seedDatabase = async ({ reset = false } = {}) => {
  if (reset) {
    await Promise.all([
      User.deleteMany({}),
      Project.deleteMany({}),
      Team.deleteMany({}),
      Invitation.deleteMany({}),
      JoinRequest.deleteMany({}),
      Task.deleteMany({}),
      Message.deleteMany({}),
      Report.deleteMany({}),
    ]);
  } else {
    const existingCount = await User.countDocuments();
    if (existingCount > 0) {
      return { seeded: false, message: 'Database already contains data' };
    }
  }

  // 1. Users (hashed automatically via User pre-save hook)
  const [admin, arjun, maya, priya, lucas, sophia] = await User.create([
    {
      name: 'Dr. Elena Vance',
      email: 'admin@teamup.edu',
      password: 'Admin@123',
      role: 'admin',
      department: 'Academic Innovation Office',
      academicYear: 'Staff',
      bio: 'Platform administrator overseeing student project integrity and community safety.',
      skills: ['Platform Governance', 'Project Review', 'Mentorship'],
      interests: ['EdTech', 'Student Innovation'],
      availability: 'Available',
    },
    {
      name: 'Arjun Mehta',
      email: 'arjun@teamup.edu',
      password: 'Student@123',
      role: 'leader',
      department: 'Computer Science',
      academicYear: 'Senior',
      bio: 'Full-stack builder passionate about campus productivity apps and scalable MERN architectures.',
      skills: ['React', 'Node.js', 'MongoDB', 'Express', 'Bootstrap', 'REST APIs'],
      interests: ['EdTech', 'Full-Stack Web', 'Cloud Architecture'],
      availability: 'Open to Collaborate',
      githubUrl: 'https://github.com/arjunmehta-dev',
      portfolioUrl: 'https://arjunmehta.dev',
    },
    {
      name: 'Maya Lin',
      email: 'maya@teamup.edu',
      password: 'Student@123',
      role: 'leader',
      department: 'Data Science & AI',
      academicYear: 'Junior',
      bio: 'Machine learning enthusiast building sustainability and healthcare analytics tools.',
      skills: ['Python', 'TensorFlow', 'React', 'Data Visualization', 'SQL'],
      interests: ['Sustainability', 'Healthcare AI', 'Climate Tech'],
      availability: 'Open to Collaborate',
      githubUrl: 'https://github.com/mayalin-ai',
    },
    {
      name: 'Priya Sharma',
      email: 'priya@teamup.edu',
      password: 'Student@123',
      role: 'member',
      department: 'Software Engineering',
      academicYear: 'Junior',
      bio: 'Frontend developer and UI designer focused on clean, accessible Bootstrap & React interfaces.',
      skills: ['React', 'Bootstrap', 'CSS', 'JavaScript', 'UI/UX Design'],
      interests: ['EdTech', 'Design Systems', 'Sustainability'],
      availability: 'Available',
      githubUrl: 'https://github.com/priyasharma-ui',
    },
    {
      name: 'Lucas Rivera',
      email: 'lucas@teamup.edu',
      password: 'Student@123',
      role: 'member',
      department: 'Computer Science',
      academicYear: 'Sophomore',
      bio: 'Backend & API developer who loves MongoDB schemas, authentication, and automated testing.',
      skills: ['Node.js', 'Express', 'MongoDB', 'JWT', 'REST APIs', 'Git'],
      interests: ['Full-Stack Web', 'Developer Tools', 'Cloud Architecture'],
      availability: 'Available',
      githubUrl: 'https://github.com/lucasrivera-backend',
    },
    {
      name: 'Sophia Chen',
      email: 'sophia@teamup.edu',
      password: 'Student@123',
      role: 'member',
      department: 'Cybersecurity',
      academicYear: 'Junior',
      bio: 'Security-minded developer interested in privacy-preserving web apps and data analytics.',
      skills: ['Python', 'Security Auditing', 'React', 'SQL', 'Linux'],
      interests: ['Cybersecurity', 'Climate Tech', 'Healthcare AI'],
      availability: 'Open to Collaborate',
      githubUrl: 'https://github.com/sophiachen-sec',
    },
  ]);

  const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  const nextQuarter = new Date(Date.now() + 65 * 24 * 60 * 60 * 1000);

  // 2. Projects
  const [proj1, proj2, proj3, proj4] = await Project.create([
    {
      title: 'CampusPulse – Smart Campus Event Hub',
      description:
        'A centralized student hub for discovering campus hackathons, club workshops, and study jams with personalized skill tags and RSVP analytics.',
      category: 'Web Development',
      leader: arjun._id,
      requiredSkills: ['React', 'Bootstrap', 'Node.js', 'MongoDB'],
      interests: ['EdTech', 'Full-Stack Web'],
      maxTeamSize: 4,
      status: 'In Progress',
      deadline: nextMonth,
      progress: 50,
      isFeatured: true,
    },
    {
      title: 'EcoTrack – Campus Carbon Footprint Analyzer',
      description:
        'Data-driven web dashboard helping dorms and student clubs measure weekly energy, transit, and dining emissions with actionable reduction challenges.',
      category: 'AI / ML',
      leader: maya._id,
      requiredSkills: ['Python', 'React', 'Data Visualization', 'SQL'],
      interests: ['Sustainability', 'Climate Tech'],
      maxTeamSize: 4,
      status: 'Open',
      deadline: nextQuarter,
      progress: 33,
      isFeatured: true,
    },
    {
      title: 'StudySync – Peer Code Review Rooms',
      description:
        'Collaborative study rooms for computer science students to share code snippets, track assignment milestones, and pair-debug before exams.',
      category: 'Developer Tools',
      leader: arjun._id,
      requiredSkills: ['JavaScript', 'Node.js', 'Express', 'MongoDB'],
      interests: ['Developer Tools', 'EdTech'],
      maxTeamSize: 3,
      status: 'Open',
      deadline: nextQuarter,
      progress: 0,
      isFeatured: false,
    },
    {
      title: 'MediBridge – Campus Clinic Triage Assistant',
      description:
        'Structured symptom intake and appointment prep web portal built for the annual HealthTech Hackathon.',
      category: 'Healthcare Tech',
      leader: maya._id,
      requiredSkills: ['Python', 'React', 'REST APIs'],
      interests: ['Healthcare AI'],
      maxTeamSize: 3,
      status: 'Completed',
      progress: 100,
      isFeatured: false,
    },
  ]);

  // 3. Teams
  const [team1, team2, team3, team4] = await Team.create([
    {
      name: 'CampusPulse Core Team',
      project: proj1._id,
      leader: arjun._id,
      maxSize: proj1.maxTeamSize,
      description: 'Building the frontend dashboard and REST backend for CampusPulse.',
      members: [
        { user: arjun._id, roleInTeam: 'Team Leader' },
        { user: priya._id, roleInTeam: 'Frontend & UI Lead' },
      ],
    },
    {
      name: 'EcoTrack Analytics Squad',
      project: proj2._id,
      leader: maya._id,
      maxSize: proj2.maxTeamSize,
      description: 'ML modeling and sustainability metrics visualization.',
      members: [
        { user: maya._id, roleInTeam: 'Team Leader' },
        { user: sophia._id, roleInTeam: 'Data & Security Analyst' },
      ],
    },
    {
      name: 'StudySync Builders',
      project: proj3._id,
      leader: arjun._id,
      maxSize: proj3.maxTeamSize,
      description: 'Peer learning and real-time study room architecture.',
      members: [
        { user: arjun._id, roleInTeam: 'Team Leader' },
        { user: lucas._id, roleInTeam: 'Backend API Developer' },
      ],
    },
    {
      name: 'MediBridge Hackathon Team',
      project: proj4._id,
      leader: maya._id,
      maxSize: proj4.maxTeamSize,
      description: 'Completed HealthTech Hackathon submission.',
      members: [
        { user: maya._id, roleInTeam: 'Team Leader' },
        { user: priya._id, roleInTeam: 'UI Developer' },
        { user: lucas._id, roleInTeam: 'Backend Engineer' },
      ],
    },
  ]);

  proj1.team = team1._id;
  proj2.team = team2._id;
  proj3.team = team3._id;
  proj4.team = team4._id;
  await Promise.all([proj1.save(), proj2.save(), proj3.save(), proj4.save()]);

  // 4. Invitations
  await Invitation.create([
    {
      project: proj1._id,
      team: team1._id,
      sender: arjun._id,
      recipient: sophia._id,
      roleOffered: 'API Security & Testing',
      message: 'Hi Sophia! Would love your help hardening our JWT auth and club admin endpoints.',
      status: 'Pending',
    },
    {
      project: proj2._id,
      team: team2._id,
      sender: maya._id,
      recipient: priya._id,
      roleOffered: 'Frontend Dashboard Designer',
      message: 'Hey Priya, your Bootstrap + React skills would make EcoTrack charts shine!',
      status: 'Pending',
    },
  ]);

  // 5. JoinRequests
  await JoinRequest.create([
    {
      project: proj1._id,
      team: team1._id,
      applicant: lucas._id,
      leader: arjun._id,
      message: 'I have built Express + MongoDB RSVP APIs before and would love to own the backend!',
      skillsOffered: ['Node.js', 'Express', 'MongoDB'],
      status: 'Pending',
    },
    {
      project: proj2._id,
      team: team2._id,
      applicant: lucas._id,
      leader: maya._id,
      message: 'Happy to help connect the Python analytics service to a Node REST gateway.',
      skillsOffered: ['Node.js', 'REST APIs'],
      status: 'Pending',
    },
  ]);

  // 6. Tasks
  await Task.create([
    {
      project: proj1._id,
      title: 'Design responsive event card grid in Bootstrap',
      description: 'Implement blue-and-white event cards with category badges and RSVP counts.',
      assignedTo: priya._id,
      assignedBy: arjun._id,
      status: 'Done',
      priority: 'High',
      dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      tags: ['Frontend', 'Bootstrap'],
    },
    {
      project: proj1._id,
      title: 'Implement JWT authentication & student middleware',
      description: 'Add role-based route protection and bcrypt password hashing.',
      assignedTo: arjun._id,
      assignedBy: arjun._id,
      status: 'Done',
      priority: 'Urgent',
      dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      tags: ['Backend', 'Security'],
    },
    {
      project: proj1._id,
      title: 'Build club event filter & search bar',
      description: 'Support keyword search plus date and skill-tag filtering.',
      assignedTo: priya._id,
      assignedBy: arjun._id,
      status: 'In Progress',
      priority: 'Medium',
      dueDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      tags: ['React', 'UI'],
    },
    {
      project: proj1._id,
      title: 'Create MongoDB aggregation for weekly event stats',
      description: 'Expose GET /api/events/stats for club leaders.',
      assignedTo: arjun._id,
      assignedBy: arjun._id,
      status: 'Todo',
      priority: 'Medium',
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      tags: ['MongoDB', 'API'],
    },
    {
      project: proj2._id,
      title: 'Clean campus transit dataset & compute baseline',
      description: 'Normalize shuttle and bike-share logs into CO2e factors.',
      assignedTo: maya._id,
      assignedBy: maya._id,
      status: 'Done',
      priority: 'High',
      dueDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
      tags: ['Python', 'Data'],
    },
    {
      project: proj2._id,
      title: 'Audit student data anonymization rules',
      description: 'Ensure dorm-level metrics never expose individual student IDs.',
      assignedTo: sophia._id,
      assignedBy: maya._id,
      status: 'Review',
      priority: 'High',
      dueDate: new Date(Date.now() + 8 * 24 * 60 * 60 * 1000),
      tags: ['Security', 'Privacy'],
    },
    {
      project: proj2._id,
      title: 'Build sustainability challenge leaderboard UI',
      description: 'Show top participating dorms with progress bars.',
      assignedTo: sophia._id,
      assignedBy: maya._id,
      status: 'Todo',
      priority: 'Medium',
      dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
      tags: ['React', 'Charts'],
    },
    {
      project: proj4._id,
      title: 'Finalize triage flow & API integration',
      description: 'Completed and presented at HealthTech Demo Day.',
      assignedTo: lucas._id,
      assignedBy: maya._id,
      status: 'Done',
      priority: 'High',
      tags: ['Release'],
    },
  ]);

  // 7. Messages
  const [msg1, msg2, msg3] = await Message.create([
    {
      project: proj1._id,
      team: team1._id,
      sender: arjun._id,
      content: 'Welcome to CampusPulse! Let us aim to finish the event filter sprint by Friday.',
      messageType: 'announcement',
    },
    {
      project: proj1._id,
      team: team1._id,
      sender: priya._id,
      content: 'I just pushed the responsive Bootstrap event cards. Starting the search filter next!',
      messageType: 'text',
    },
    {
      project: proj1._id,
      team: team1._id,
      sender: arjun._id,
      content: 'Awesome work Priya! Also sent an invite to Sophia and reviewing Lucas join request.',
      messageType: 'text',
    },
    {
      project: proj2._id,
      team: team2._id,
      sender: maya._id,
      content: 'Dataset baseline is ready. Sophia, let me know once the privacy review is complete.',
      messageType: 'announcement',
    },
    {
      project: proj2._id,
      team: team2._id,
      sender: sophia._id,
      content: 'Anonymization check is in Review status—looks solid so far!',
      messageType: 'text',
    },
  ]);

  // 8. Reports
  await Report.create([
    {
      reporter: priya._id,
      targetType: 'Project',
      targetId: proj3._id,
      targetSummary: `Project: ${proj3.title}`,
      reason: 'Other',
      details: 'Sample moderation ticket: please verify whether external GitHub template links are allowed.',
      status: 'Open',
    },
    {
      reporter: maya._id,
      targetType: 'Message',
      targetId: msg2._id,
      targetSummary: `Message by ${priya.name}: "${msg2.content.slice(0, 80)}"`,
      reason: 'Spam',
      details: 'Accidental duplicate test report—verified safe.',
      status: 'Resolved',
      adminNotes: 'Reviewed and confirmed legitimate project status update.',
      resolvedBy: admin._id,
      resolvedAt: new Date(),
    },
  ]);

  return { seeded: true, message: 'Sample data seeded across all 8 collections' };
};

module.exports = { seedDatabase };
