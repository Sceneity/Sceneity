declare module 'bcrypt' {
  export function hash(data: string | Buffer, saltOrRounds: string | number): Promise<string>;
  export function compare(data: string | Buffer, encrypted: string): Promise<boolean>;
  export function genSalt(rounds?: number): Promise<string>;
  const bcrypt: {
    hash: typeof hash;
    compare: typeof compare;
    genSalt: typeof genSalt;
  };
  export default bcrypt;
}

declare module 'compression' {
  const compression: ((options?: Record<string, any>) => any) & { filter?: any };
  export default compression;
}

declare module 'cookie-parser' {
  const cookieParser: (secret?: string | string[], options?: Record<string, any>) => any;
  export default cookieParser;
}

declare module 'multer' {
  interface MulterInstance {
    single(fieldname: string): any;
    array(fieldname: string, maxCount?: number): any;
    fields(fields: Array<{ name: string; maxCount?: number }>): any;
    any(): any;
    none(): any;
  }
  function multer(options?: Record<string, any>): MulterInstance;
  namespace multer {
    export function diskStorage(options: Record<string, any>): any;
    export function memoryStorage(): any;
  }
  export default multer;
}

declare module 'nodemailer' {
  export function createTransport(transport: any, defaults?: any): any;
  export function getTestMessageUrl(info: any): string | false;
  const nodemailer: {
    createTransport: typeof createTransport;
    getTestMessageUrl: typeof getTestMessageUrl;
  };
  export default nodemailer;
}

declare module 'otp-generator' {
  export function generate(length?: number, options?: Record<string, any>): string;
  const otpGenerator: { generate: typeof generate };
  export default otpGenerator;
}

declare module 'pdfkit' {
  export default class PDFDocument {
    constructor(options?: Record<string, any>);
    [key: string]: any;
  }
}

declare module 'fluent-ffmpeg' {
  const ffmpeg: ((input?: any, options?: any) => any) & {
    setFfmpegPath(path: string): void;
    setFfprobePath(path: string): void;
    ffprobe(file: string, cb: (err: any, metadata: any) => void): void;
    [key: string]: any;
  };
  export default ffmpeg;
}

declare module 'ffmpeg-static' {
  const path: string | null;
  export default path;
}

declare module '@ffmpeg-installer/ffmpeg' {
  export const path: string;
  const ffmpegInstaller: { path: string };
  export default ffmpegInstaller;
}

declare module '@ffprobe-installer/ffprobe' {
  export const path: string;
  const ffprobeInstaller: { path: string };
  export default ffprobeInstaller;
}

declare module 'razorpay' {
  export default class Razorpay {
    constructor(options: { key_id: string; key_secret: string });
    orders: any;
    payments: any;
    subscriptions: any;
    [key: string]: any;
  }
}

declare module '@paypal/checkout-server-sdk' {
  export const core: any;
  export const orders: any;
  const paypal: any;
  export default paypal;
}

declare module 'rate-limit-redis' {
  export class RedisStore {
    constructor(options: Record<string, any>);
    [key: string]: any;
  }
  export default RedisStore;
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: any;
    admin?: any;
    file?: any;
    files?: any;
    rawBody?: Buffer;
    requestId?: string;
    io?: any;
    [key: string]: any;
  }
}
