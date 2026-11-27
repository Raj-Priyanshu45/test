import { renderToString, renderToStaticMarkup } from 'react-dom/server';
import App from './App';
import EnquirySheet from './EnquirySheet';
export const render = () => renderToString(<App />);
export const renderSheet = () => '<!doctype html>' + renderToStaticMarkup(<EnquirySheet />);
