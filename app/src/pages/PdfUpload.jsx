import React, { useContext, useEffect, useRef, useState } from "react";
import { UserDataContext } from '../context/UserContext';
import axios from 'axios';
import ErrorPop from '../components/General/ErrorPop';
import Loading from '../components/General/Loading';
import EmptyState from '../components/UI/EmptyState';
import { Skeleton } from '../components/UI/Skeleton';
import { toast } from '../components/UI/toast';
import { useNavigate } from "react-router-dom";
import { MdOutlineLocalPrintshop, MdCheckCircle, MdPictureAsPdf, MdClose } from "react-icons/md";
import { FiUploadCloud } from "react-icons/fi";

const MAX_MB = 20;

const PdfUpload = () => {
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [comments, setComments] = useState("");
  const [vendors, setVendors] = useState([]);
  const [loadingVendors, setLoadingVendors] = useState(true);
  const [selectedVendor, setSelectedVendor] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const { user } = useContext(UserDataContext);

  useEffect(() => {
    axios.get(`${import.meta.env.VITE_SHOP_BASE_URL}/get-printers`)
      .then((res) => setVendors(res?.data?.printers || []))
      .catch((e) => setError(e?.response?.data?.message || "Failed to fetch print shops."))
      .finally(() => setLoadingVendors(false));
  }, []);

  const pickFile = (f) => {
    setError("");
    if (!f) return;
    if (f.type !== "application/pdf") return setError("Please choose a PDF file.");
    if (f.size > MAX_MB * 1024 * 1024) return setError(`The PDF must be under ${MAX_MB} MB.`);
    setFile(f);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    setError("");
    if (!selectedVendor) return setError("Choose a print shop first.");
    if (!file) return setError("Add your PDF first.");

    setIsLoading(true);
    try {
      setStatus("Uploading your PDF…");
      const response = await fetch(
        `https://www.filestackapi.com/api/store/S3?key=${import.meta.env.VITE_FILESTACK_API_KEY}`,
        { method: "POST", body: file, headers: { "Content-Type": file.type } }
      );
      if (!response.ok) throw new Error("upload");
      const data = await response.json();

      setStatus("Sending it to the shop…");
      await axios.post(`${import.meta.env.VITE_CART_BASE_URL}/print/request`, {
        fileLink: data.url,
        vendorId: selectedVendor,
        comments,
        userId: user?._id,
      });
      toast.success("Print request sent! Track it in Orders.");
      navigate("/order");
    } catch (err) {
      setError(err?.response?.data?.message || (err.message === "upload" ? "Could not upload the file. Please try again." : "Could not send the print request."));
    } finally {
      setIsLoading(false);
      setStatus("");
    }
  };

  const Step = ({ n, title, done }) => (
    <h2 className="flex items-center gap-3 font-bold text-lg mb-4">
      <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm transition-colors ${done ? 'bg-green-600 text-white' : 'bg-brand text-white'}`}>
        {done ? <MdCheckCircle size={18} /> : n}
      </span>
      {title}
    </h2>
  );

  return (
    <div className="page">
      <h1 className="page-title">Print on demand</h1>
      <p className="text-gray-500 mb-6">Pick a shop, drop your PDF, collect the prints.</p>

      {loadingVendors ? (
        <div className="grid gap-4 sm:grid-cols-2"><Skeleton className="h-24" /><Skeleton className="h-24" /></div>
      ) : vendors.length === 0 ? (
        <div className="card"><EmptyState icon={MdOutlineLocalPrintshop} title="No print shops yet" text="This service is not available in your area right now." /></div>
      ) : (
        <form onSubmit={handleUpload} className="grid gap-6 lg:grid-cols-2 items-start">
          <section className="card p-5">
            <Step n={1} title="Choose a print shop" done={!!selectedVendor} />
            <div className="grid gap-3">
              {vendors.map((v) => {
                const on = selectedVendor === v?._id;
                return (
                  <button type="button" key={v?._id} onClick={() => setSelectedVendor(on ? "" : v?._id)}
                    className={`flex items-center gap-3 p-3 rounded-xl border-2 text-left transition-all
                      ${on ? 'border-brand bg-brand-light/60' : 'border-gray-200 hover:border-gray-300 hover:-translate-y-0.5'}`}>
                    <span className="w-14 h-14 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                      {v?.shopImage ? <img src={v.shopImage} alt="" className="w-full h-full object-cover" /> : <MdOutlineLocalPrintshop className="m-auto mt-3 text-2xl text-gray-400" />}
                    </span>
                    <span className="flex-1 font-semibold">{v?.shopName}</span>
                    <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${on ? 'border-brand' : 'border-gray-300'}`}>
                      {on && <span className="w-2.5 h-2.5 rounded-full bg-brand animate-pop" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="card p-5">
            <Step n={2} title="Upload your PDF" done={!!file} />
            {file ? (
              <div className="flex items-center gap-3 p-4 rounded-xl bg-gray-50 border border-gray-200 animate-fade-in">
                <MdPictureAsPdf className="text-4xl text-red-500 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">{file.name}</p>
                  <p className="text-xs text-gray-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                </div>
                <button type="button" onClick={() => setFile(null)} aria-label="Remove file" className="w-8 h-8 rounded-full hover:bg-gray-200 flex items-center justify-center"><MdClose /></button>
              </div>
            ) : (
              <div
                role="button"
                tabIndex={0}
                onClick={() => inputRef.current?.click()}
                onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => { e.preventDefault(); setDragging(false); pickFile(e.dataTransfer.files?.[0]); }}
                className={`flex flex-col items-center justify-center text-center gap-2 p-8 rounded-2xl border-2 border-dashed cursor-pointer transition-colors
                  ${dragging ? 'border-brand bg-brand-light/60' : 'border-gray-300 hover:border-brand hover:bg-gray-50'}`}
              >
                <FiUploadCloud className={`text-4xl text-brand transition-transform ${dragging ? 'scale-125 -translate-y-1' : ''}`} />
                <p className="font-semibold">Drop your PDF here</p>
                <p className="text-sm text-gray-500">or click to browse · up to {MAX_MB} MB</p>
              </div>
            )}
            <input ref={inputRef} type="file" accept="application/pdf" className="hidden" onChange={(e) => pickFile(e.target.files?.[0])} />

            <label htmlFor="comments" className="block text-sm font-medium text-gray-700 mt-5 mb-1.5">Instructions for the shop</label>
            <input id="comments" value={comments} onChange={(e) => setComments(e.target.value)} type="text"
              placeholder="e.g. 2 copies, black and white, both sides" className="input" />

            {error && <div className="mt-4"><ErrorPop text={error} /></div>}
            <button type="submit" disabled={isLoading} className="btn-primary w-full mt-5 text-lg">
              {isLoading ? <><Loading size="sm" light /> {status}</> : <><MdOutlineLocalPrintshop size={22} /> Send to print</>}
            </button>
            <p className="text-xs text-gray-400 text-center mt-3">A 5-coin service fee is charged. Pay the shop for the prints at pickup.</p>
          </section>
        </form>
      )}
    </div>
  );
};

export default PdfUpload;
