import React, { useContext, useState } from 'react';
import InputVal from '../components/General/InputVal';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import ErrorPop from '../components/General/ErrorPop';
import Loading from '../components/General/Loading';
import { FaArrowLeftLong } from 'react-icons/fa6';
import { FiImage } from 'react-icons/fi';
import { UserDataContext } from '../context/UserContext';
import { toast } from '../components/UI/toast';

const MARKUP = 5; // percent added on top of the shop price

function AddItemsForm() {
  const navigate = useNavigate();
  const { user } = useContext(UserDataContext);
  const [errorText, setErrorText] = useState("");
  const [saving, setSaving] = useState(false);
  const [imgOk, setImgOk] = useState(true);
  const [formData, setFormData] = useState({
    itemName: '',
    itemDescription: '',
    itemImageLink: '',
    itemType: 'veg',
    price: '',
  });
  const set = (k) => (e) => setFormData((f) => ({ ...f, [k]: e.target.value }));
  const price = parseFloat(formData.price) || 0;
  const updatedPrice = Math.ceil(((100 + MARKUP) / 100) * price);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.itemName.trim() || price <= 0) return setErrorText("Add a name and a price above 0.");
    setSaving(true);
    setErrorText("");
    try {
      await axios.post(`${import.meta.env.VITE_PRODUCT_BASE_URL}/add`, {
        userId: user?._id,
        productName: formData.itemName.trim(),
        price: updatedPrice,
        isVeg: formData.itemType === 'veg',
        productImg: formData.itemImageLink.trim(),
        desc: formData.itemDescription.trim(),
      });
      toast.success(`${formData.itemName} added to your menu`);
      navigate('/editmenu');
    } catch (error) {
      setErrorText(error?.response?.data?.message || "Could not add the item.");
    } finally {
      setSaving(false);
    }
  };

  const typeBtn = (val, label, dot) => (
    <button type="button" onClick={() => setFormData((f) => ({ ...f, itemType: val }))}
      className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border-2 font-medium transition-colors
        ${formData.itemType === val ? 'border-brand bg-brand-light/60' : 'border-gray-200 hover:border-gray-300'}`}>
      <span className={`w-3 h-3 rounded-full ${dot}`} /> {label}
    </button>
  );

  return (
    <div className="page">
      <header className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate("/editmenu")} aria-label="Back" className="w-10 h-10 shrink-0 rounded-full bg-white shadow-card hover:bg-gray-100 flex items-center justify-center transition-colors">
          <FaArrowLeftLong />
        </button>
        <div>
          <h1 className="page-title">Add a menu item</h1>
          <p className="text-sm text-gray-500">Fill in the details. The preview updates as you type.</p>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-5 items-start">
        <form onSubmit={handleSubmit} className="lg:col-span-3 card p-6">
          <InputVal fieldVal="Item name" type="text" value={formData.itemName} onChange={set('itemName')} placeholder="e.g. Paneer Tikka Roll" />
          <InputVal fieldVal="Description" type="text" value={formData.itemDescription} onChange={set('itemDescription')} placeholder="One line about the dish" />
          <InputVal fieldVal="Image link" type="url" value={formData.itemImageLink} onChange={(e) => { setImgOk(true); set('itemImageLink')(e); }} placeholder="https://…" icon={FiImage} />

          <p className="text-sm font-medium text-gray-700 mb-1.5">Type</p>
          <div className="flex gap-3 mb-4">
            {typeBtn('veg', 'Veg', 'bg-green-600')}
            {typeBtn('nonVeg', 'Non-veg', 'bg-red-700')}
          </div>

          <InputVal fieldVal="Your price (₹)" type="number" min={1} value={formData.price} onChange={set('price')} placeholder="0" />
          <p className="text-sm text-gray-500 -mt-2 mb-4">Shown on the menu as <b className="text-gray-900">₹{updatedPrice}</b> (UniMart adds {MARKUP}%).</p>

          {errorText && <div className="mb-4"><ErrorPop text={errorText} /></div>}
          <button type="submit" disabled={saving} className="btn-primary w-full text-lg">
            {saving ? <Loading size="sm" light /> : 'Add to menu'}
          </button>
        </form>

        {/* Live preview */}
        <aside className="lg:col-span-2 lg:sticky lg:top-8">
          <p className="text-sm font-semibold text-gray-500 mb-2">Preview</p>
          <div className="card overflow-hidden">
            <div className="h-48 bg-gray-100 flex items-center justify-center">
              {formData.itemImageLink && imgOk
                ? <img src={formData.itemImageLink} onError={() => setImgOk(false)} alt="" className="w-full h-full object-cover animate-fade-in" />
                : <FiImage className="text-5xl text-gray-300" />}
            </div>
            <div className="p-4">
              <span className={`inline-flex items-center justify-center w-4 h-4 border-2 rounded-sm ${formData.itemType === 'veg' ? 'border-green-600' : 'border-red-700'}`}>
                <span className={`w-2 h-2 rounded-full ${formData.itemType === 'veg' ? 'bg-green-600' : 'bg-red-700'}`} />
              </span>
              <h3 className="text-lg font-semibold mt-1">{formData.itemName || 'Item name'}</h3>
              <p className="font-bold">₹{updatedPrice}</p>
              <p className="text-sm text-gray-500 mt-1">{formData.itemDescription || 'Description'}</p>
            </div>
          </div>
          {!imgOk && <p className="text-sm text-red-600 mt-2">That image link does not load. Try another.</p>}
        </aside>
      </div>
    </div>
  );
}

export default AddItemsForm;
