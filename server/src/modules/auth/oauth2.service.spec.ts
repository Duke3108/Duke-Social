import { OAuth2Service } from './oauth2.service';
//import { OAuth2RequestInput } from 'modules/auth/dto/request';

jest.mock('config/env.config', () =>
  jest.fn(() => ({
    OAUTH2_CLIENT_ID: 'test-client-id',
    OAUTH2_CLIENT_SECRET: 'test-client-secret',
    OAUTH2_API_URL: 'https://oauth2.test',
    OAUTH2_REDIRECT_URI: 'https://redirect.test',
  })),
);

describe('OAuth2Service', () => {
  let service: OAuth2Service;
  const mockFetch = jest.fn();

  beforeAll(() => {
    global.fetch = mockFetch; // chặn mọi request thật ra ngoài, mockFetch sẽ được theo dõi và trả dữ liệu giả.
  });

  beforeEach(() => {
    jest.clearAllMocks();
    service = new OAuth2Service();
  });

  describe('callOAuth2Api', () => {
    it('should call fetch with correct args', async () => {
      const mockResponse = { access_token: '123' };
      mockFetch.mockResolvedValueOnce({
        json: jest.fn().mockResolvedValueOnce(mockResponse),
      });

      const body = { grant_type: 'authorization_code', code: 'abc' };

      const result = await service.callOAuth2Api('/oauth2/token', body, 'POST');

      expect(mockFetch).toHaveBeenCalledWith(
        'https://oauth2.test/oauth2/token',
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: expect.any(URLSearchParams),
        }),
      );
      expect(result).toEqual(mockResponse);
    });
  });

  //   describe('getOAuth2Token', () => {
  //     it('should call callOAuth2Api with correct args', async () => {
  //       const payload: OAuth2RequestInput = {
  //         code: 'auth-code',
  //       } as OAuth2RequestInput;
  //       const spy = jest
  //         .spyOn<any, any>(service, 'callOAuth2Api')
  //         .mockResolvedValueOnce({ token: 'mock-token' });

  //       const result = await service.getOAuth2Token(payload);

  //       expect(spy).toHaveBeenCalledWith(
  //         '/oauth2/token',
  //         expect.objectContaining({
  //           grant_type: 'authorization_code',
  //           code: 'auth-code',
  //         }),
  //         'POST',
  //       );
  //       expect(result).toEqual({ token: 'mock-token' });
  //     });
  //   });

  //   describe('decodeORYTokenOAuth2', () => {
  //     it('should call callOAuth2Api with correct args', async () => {
  //       const spy = jest
  //         .spyOn<any, any>(service, 'callOAuth2Api')
  //         .mockResolvedValueOnce({ sub: 'user-1' });

  //       const result = await service.decodeORYTokenOAuth2('access-123');

  //       expect(spy).toHaveBeenCalledWith(
  //         '/userinfo',
  //         { access_token: 'access-123' },
  //         'POST',
  //       );
  //       expect(result).toEqual({ sub: 'user-1' });
  //     });
  //   });
});
