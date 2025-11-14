import { useEffect, useState } from 'react';
import SectionHeader from '../components/common/SectionHeader';
import TransactionTable from '../components/transactions/TransactionTable';
import { getTransactions } from '../api/endpoints';
import { Transaction } from '../types';

const TransactionsPage = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  const load = async () => {
    try {
      const data = await getTransactions({ limit: 25 });
      setTransactions(data.items);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error(error);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-6">
      <SectionHeader title="Transactions" description="Complete accounting of your account movements" />
      <TransactionTable transactions={transactions} />
    </div>
  );
};

export default TransactionsPage;
