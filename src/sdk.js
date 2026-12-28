import { initSdk, encodePayAddress, extractUserPublicKeys, createUserKeyring, isValidPayAddress } from '@anomaorg/anoma-app-sdk';
import qrcode from 'qrcode-generator';

const ready = initSdk();
window.Anoma = {
  async payAddress() {
    await ready;
    return encodePayAddress(extractUserPublicKeys(createUserKeyring()));
  },
  async isPayAddress(text) {
    await ready;
    try { return isValidPayAddress(text); } catch { return false; }
  },
  qr(text) {
    const q = qrcode(0, 'M');
    q.addData(text);
    q.make();
    return q;
  }
};
