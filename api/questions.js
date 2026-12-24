const { proxyToWorker } = require("./_proxy.js");

module.exports = (req, res) => proxyToWorker(req, res, "/api/questions");
module.exports.config = { api: { bodyParser: false }, maxDuration: 60 };
