const { proxyToWorker } = require("./_proxy.js");

module.exports = (req, res) => proxyToWorker(req, res, "/api/explain");
module.exports.config = { api: { bodyParser: false }, maxDuration: 60 };
