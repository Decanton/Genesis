// Simulating an in-memory database for the strict puzzle requirements
// (Since we can't spin up external DBs in the puzzle environment easily)
const db = {
  users: [],
  tasks: [],
  projects: [],
  reset: () => {
    db.users = [];
    db.tasks = [];
    db.projects = [];
  }
};

module.exports = db;
