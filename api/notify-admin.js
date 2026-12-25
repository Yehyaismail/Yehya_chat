const { proxyToWorker } = require("./_proxy");
module.exports = (req, res) => proxyToWorker(req, res, "/api/notify-admin");
