const mockCreatePoll = jest.fn();
const mockGetPoll = jest.fn();
const mockPollExists = jest.fn();
const mockRecordVote = jest.fn();
const mockGetResults = jest.fn();

module.exports = {
  createPoll: mockCreatePoll,
  getPoll: mockGetPoll,
  pollExists: mockPollExists,
  recordVote: mockRecordVote,
  getResults: mockGetResults
};
