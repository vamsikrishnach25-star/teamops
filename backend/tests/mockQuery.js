// Mongoose query builders are chainable (`.populate().select()...`) and only
// resolve once awaited. This helper mimics that shape so controller code can
// call `Model.find(...).populate(...)` against a mocked model and still work
// unmodified in tests, without needing a real database connection.
function mockQuery(resolvedValue) {
  const query = {};
  ['populate', 'select', 'sort', 'lean', 'limit', 'skip'].forEach((method) => {
    query[method] = jest.fn(() => query);
  });
  query.then = (resolve, reject) => Promise.resolve(resolvedValue).then(resolve, reject);
  query.catch = (reject) => Promise.resolve(resolvedValue).catch(reject);
  return query;
}

module.exports = { mockQuery };
