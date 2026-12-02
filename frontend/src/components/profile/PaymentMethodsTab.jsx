import { HiOutlineCash, HiOutlineCreditCard, HiOutlineLibrary } from "react-icons/hi";
import { cbeBankDetails } from "../../context/ShopContext";

const Method = ({ icon: Icon, title, children }) => (
  <div className="rounded-3xl border border-border bg-white p-5 shadow-card">
    <div className="mb-3 flex items-center gap-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primaryLight">
        <Icon className="text-primary" size={18} />
      </div>
      <p className="font-display text-lg font-semibold text-ink">{title}</p>
    </div>
    <div className="text-sm text-stone">{children}</div>
  </div>
);

const PaymentMethodsTab = () => (
  <div>
    <h1 className="font-display text-3xl font-medium text-ink md:text-4xl">Payment Methods</h1>
    <p className="mb-8 mt-1 text-sm text-stone">
      The ways you can pay at checkout. Yuna doesn't keep your payment details.
    </p>

    <div className="space-y-4">
      <Method icon={HiOutlineCreditCard} title="Pay online (Chapa)">
        Choose Chapa at checkout and finish the payment on Chapa's secure page.
      </Method>

      <Method icon={HiOutlineLibrary} title="CBE bank transfer">
        <p>Send the total to this account, then upload your payment screenshot at checkout.</p>
        <dl className="mt-3 space-y-1 text-ink2">
          <div className="flex gap-2"><dt className="w-28 text-stone">Bank</dt><dd className="font-medium">{cbeBankDetails.bankName}</dd></div>
          <div className="flex gap-2"><dt className="w-28 text-stone">Account number</dt><dd className="font-medium">{cbeBankDetails.accountNumber}</dd></div>
          <div className="flex gap-2"><dt className="w-28 text-stone">Account name</dt><dd className="font-medium">{cbeBankDetails.accountName}</dd></div>
        </dl>
      </Method>

      <Method icon={HiOutlineCash} title="Cash on delivery">
        Pay in cash when your order arrives.
      </Method>
    </div>
  </div>
);

export default PaymentMethodsTab;