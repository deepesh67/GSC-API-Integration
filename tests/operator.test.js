const axios = require('axios');
const operatorService = require('../src/services/gscOperatorService');

jest.mock('axios');

describe('GSC Operator APIs', () => {
  beforeEach(() => {
    process.env.GSC_API_BASE_URL = 'https://mock.gsimw.com';
    process.env.GSC_OPERATOR_CODE = 'ABCD';
    process.env.GSC_SECRET_KEY = 'secret';
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('launchGame should call correct endpoint and return data', async () => {
    const mockData = { code: 200, message: "", url: "https://mock.url" };
    axios.post.mockResolvedValueOnce({ data: mockData });

    const result = await operatorService.launchGame({
      member_account: 'testuser',
      password: 'password',
      currency: 'USD',
      product_code: 1001,
      game_type: 'Slot',
      ip: '127.0.0.1',
      platform: 'WEB',
      operator_lobby_url: 'https://lobby'
    });

    expect(axios.post).toHaveBeenCalledWith(
      'https://mock.gsimw.com/api/operators/launch-game',
      expect.objectContaining({
        member_account: 'testuser',
        operator_code: 'ABCD',
        sign: expect.any(String)
      })
    );
    expect(result).toEqual(mockData);
  });

  it('getWagerList should call correct endpoint', async () => {
    axios.get.mockResolvedValueOnce({ data: { wagers: [] } });

    await operatorService.getWagerList({ start: 1, end: 2 });
    
    expect(axios.get).toHaveBeenCalledWith(
      'https://mock.gsimw.com/api/operators/wagers',
      expect.objectContaining({
        params: expect.objectContaining({
          start: 1,
          end: 2,
          operator_code: 'ABCD'
        })
      })
    );
  });
});
