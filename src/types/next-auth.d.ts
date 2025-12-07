// types/next-auth.d.ts
import 'next-auth';

declare module 'next-auth' {
  interface User {
    id: string;
    email: string;
    role: string;
    mustChangePassword: boolean;
  }

  interface Session {
    user: {
      id: string;
      email: string;
      role: string;
      mustChangePassword: boolean;
    };
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string;
    role: string;
    mustChangePassword: boolean;
  }
}
