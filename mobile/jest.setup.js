// Native modules that do not exist under Node are replaced by plain stand-ins for tests.
jest.mock('@op-engineering/op-sqlite', () => ({ open: jest.fn() }));
