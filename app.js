export default function appSrc(express, bodyParser, createReadStream, crypto, http) {
  const app = express();
  const LOGIN = 'galimzianov_ivan';

  app.use(bodyParser.urlencoded({ extended: false }));
  app.use(bodyParser.json());
  app.use(bodyParser.text({ type: '*/*' }));

  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', '*');
    res.setHeader('Access-Control-Allow-Headers', 'Access-Control-Allow-Headers, Content-Type, x-author, ngrok-skip-browser-warning');

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    next();
  });

  app.use((req, res, next) => {
    const url = new URL(req.originalUrl, 'http://localhost');
    if (url.pathname !== '/' && !url.pathname.endsWith('/')) {
      res.redirect(308, `${url.pathname}/${url.search}`);
      return;
    }
    next();
  });

  app.get('/login/', (req, res) => {
    res.type('text/plain').send(LOGIN);
  });

  app.all('/code/', (req, res) => {
    const filePath = import.meta.url.substring(7);
    res.type('text/plain');

    const stream = createReadStream(filePath);
    stream.on('error', () => {
      res.status(500).end();
    });
    stream.pipe(res);
  });

  app.get('/sha1/:input/', (req, res) => {
    const hash = crypto.createHash('sha1').update(req.params.input).digest('hex');
    res.type('text/plain').send(hash);
  });

  const getAddr = (req) => {
    if (req.method === 'POST') {
      if (req.body && typeof req.body === 'object' && typeof req.body.addr === 'string') {
        return req.body.addr;
      }

      if (typeof req.body === 'string') {
        return new URLSearchParams(req.body).get('addr') || '';
      }
    }

    if (typeof req.query.addr === 'string') {
      return req.query.addr;
    }

    return '';
  };

  app.all('/req/', (req, res) => {
    const addr = getAddr(req);

    if (!addr) {
      res.status(400).type('text/plain').send('');
      return;
    }

    http.get(addr, (remoteRes) => {
      let data = '';

      remoteRes.setEncoding('utf8');
      remoteRes.on('data', (chunk) => {
        data += chunk;
      });

      remoteRes.on('end', () => {
        res.type('text/plain').send(data);
      });
    }).on('error', () => {
      res.status(502).type('text/plain').send('');
    });
  });

  app.all('*', (req, res) => {
    res.type('text/plain').send(LOGIN);
  });

  return app;
}