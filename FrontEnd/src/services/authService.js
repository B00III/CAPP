import { MOCK_USERS } from './providers/mock/mockAttendanceData';

const TOKEN_KEY = 'eams_access_token';
const USER_KEY = 'eams_user';

class AuthService {
  isAuthenticated() {
    return !!localStorage.getItem(TOKEN_KEY);
  }

  getStoredUser() {
    const data = localStorage.getItem(USER_KEY);
    return data ? JSON.parse(data) : null;
  }

  async login(email, password) {
    await new Promise((res) => setTimeout(res, 400));
    const normalizedEmail = email.toLowerCase().trim();
    const user = MOCK_USERS.find((u) => u.email.toLowerCase() === normalizedEmail);

    if (!user) {
      throw new Error('Invalid email or password.');
    }

    const token = `mock_jwt_token_${user.id}_${Date.now()}`;
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));

    return { user, token };
  }

  logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }
}

export const authService = new AuthService();
