import type { DefaultSession } from 'next-auth';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      avatar?: string;
      /** موجودة فقط أثناء دخول مدير/مدرب بحساب طالب — هوية المدير الحقيقي */
      impersonatedBy?: { id: string; name: string };
    } & DefaultSession['user'];
  }

  interface User {
    avatar?: string;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id?: string;
    avatar?: string;
    /** معرّف المدير/المدرب الحقيقي أثناء الدخول بحساب طالب */
    impersonatorId?: string;
    impersonatorName?: string;
  }
}
