/* ==========================================================================
   Code for Module 2: programs in MATLAB and Python
   One entry a program, keyed by a short name. Each program draws a figure
   from the section and prints the numbers the section computes, with the
   same wording in both languages, so `out` is one text for both. MATLAB uses
   no toolbox; Python uses NumPy and Matplotlib only.
   `title`, `what` and `try` are student text and go through md(); the code
   is plain text. A section closes with a code page (`CODE_BANKS_M2`) that
   pages through its programs.
   verify/code_check.py runs every entry in both languages and compares what
   it prints with `out`.
   ========================================================================== */
const CODE_BANKS_M2 = {
  'm2-code-fade':    ['fade-margin', 'fade-budget', 'fade-rician'],
  'm2-code-doppler': ['dop-shift', 'dop-packet', 'dop-corr'],
  'm2-code-delay':   ['delay-pdp', 'delay-class', 'delay-freq']
};

const CODE_M2 = {
/* -------------------------------------------------------------- 2.1 ---- */
'fade-margin': {
  title:'The fade margin for Rayleigh fading',
  what:'In Rayleigh fading the received power is exponential, so a reliability $R$ needs the margin $M=-10\\log_{10}(-\\ln R)$. The program prints $M$ for four targets.',
  try:'Add $R=99.5\\%$. Predict whether the margin is nearer $20$ or $30$ dB.',
  out:'R = 90.0 %   M =  9.8 dB\nR = 95.0 %   M = 12.9 dB\nR = 99.0 %   M = 20.0 dB\nR = 99.9 %   M = 30.0 dB',
  m:`% Rayleigh fading: the power is exponential, so P(P < P_mean/m) = 1 - exp(-1/m).
% A reliability R needs the margin M = -10 log10(-ln R).
for R = [0.90 0.95 0.99 0.999]
    M = -10*log10(-log(R));          % fade margin (dB)
    fprintf('R = %4.1f %%   M = %4.1f dB\\n', 100*R, M)
end

R = linspace(0.5, 0.999, 300);       % target reliability
plot(100*R, -10*log10(-log(R)), 'LineWidth', 1.5), grid on
xlabel('reliability (%)'), ylabel('margin M (dB)')`,
  py:`import numpy as np
import matplotlib.pyplot as plt

# Rayleigh fading: the power is exponential, so P(P < P_mean/m) = 1 - exp(-1/m).
# A reliability R needs the margin M = -10 log10(-ln R).
for R in [0.90, 0.95, 0.99, 0.999]:
    M = -10*np.log10(-np.log(R))     # fade margin (dB)
    print(f'R = {100*R:4.1f} %   M = {M:4.1f} dB')

R = np.linspace(0.5, 0.999, 300)     # target reliability
plt.plot(100*R, -10*np.log10(-np.log(R)), linewidth=1.5)
plt.xlabel('reliability (%)'); plt.ylabel(r'margin $M$ (dB)')
plt.grid(True)
plt.show()`},

'fade-budget': {
  title:'A Wi-Fi link with a fade margin',
  what:'A $5$ GHz access point sends $20$ dBm through $3$ dBi to a laptop $20$ m away that needs $-80$ dBm. The program prints the mean power, the $99\\%$ margin, the slack and the outage at the sensitivity.',
  try:'Move the laptop to $d=60$ m. Predict whether the slack stays positive.',
  out:'PL = 72.4 dB   mean Pr = -49.4 dBm\nM = 20.0 dB   P99 = -69.4 dBm   slack = 10.6 dB\noutage at Pmin = 0.09 %',
  m:`% A 5 GHz Wi-Fi link in free space that must hold 99 % of the time in Rayleigh fading
lam = 3e8/5e9;                       % wavelength (m)
Pt = 20;  Gt = 3;  Gr = 0;  d = 20;  Pmin = -80;   % dBm, dBi, dBi, m, dBm
PL = 20*log10(4*pi*d/lam);           % free-space loss (dB)
Pr = Pt + Gt + Gr - PL;              % mean received power (dBm)
M = -10*log10(-log(0.99));           % Rayleigh margin for 99 % (dB)
Pout = 1 - exp(-10^((Pmin - Pr)/10));   % P(power below Pmin)
fprintf('PL = %.1f dB   mean Pr = %.1f dBm\\n', PL, Pr)
fprintf('M = %.1f dB   P99 = %.1f dBm   slack = %.1f dB\\n', M, Pr - M, Pr - M - Pmin)
fprintf('outage at Pmin = %.2f %%\\n', 100*Pout)

x = linspace(0, 5, 500);             % power over its mean
plot(x, exp(-x), 'LineWidth', 1.5), hold on
xline(10^((Pmin - Pr)/10), '--'), hold off, grid on   % Pmin over the mean
xlabel('P_r / mean P_r'), ylabel('pdf')`,
  py:`import numpy as np
import matplotlib.pyplot as plt

# A 5 GHz Wi-Fi link in free space that must hold 99 % of the time in Rayleigh fading
lam = 3e8 / 5e9                      # wavelength (m)
Pt, Gt, Gr, d, Pmin = 20, 3, 0, 20, -80   # dBm, dBi, dBi, m, dBm
PL = 20*np.log10(4*np.pi*d/lam)      # free-space loss (dB)
Pr = Pt + Gt + Gr - PL               # mean received power (dBm)
M = -10*np.log10(-np.log(0.99))      # Rayleigh margin for 99 % (dB)
Pout = 1 - np.exp(-10**((Pmin - Pr)/10))   # P(power below Pmin)
print(f'PL = {PL:.1f} dB   mean Pr = {Pr:.1f} dBm')
print(f'M = {M:.1f} dB   P99 = {Pr - M:.1f} dBm   slack = {Pr - M - Pmin:.1f} dB')
print(f'outage at Pmin = {100*Pout:.2f} %')

x = np.linspace(0, 5, 500)           # power over its mean
plt.plot(x, np.exp(-x), linewidth=1.5)
plt.axvline(10**((Pmin - Pr)/10), linestyle='--')   # Pmin over the mean
plt.xlabel(r'$P_r/\\bar P_r$'); plt.ylabel('pdf')
plt.grid(True)
plt.show()`},

'fade-rician': {
  title:'Fade margin with a dominant path',
  what:'A Rician channel has a dominant path with $K$ times the power of the scattered paths. The program finds the $99\\%$ margin for Rayleigh fading and for $K=6$ and $12$ dB.',
  try:'Add $K=20$ dB to the list. Predict whether the margin falls below $2$ dB.',
  out:'Rayleigh    M = 20.0 dB\nK = 6 dB    M = 11.5 dB\nK = 12 dB   M =  4.6 dB',
  m:`% Margin for 99 % in Rician fading: the 1 % point of the power, from the
% Rician pdf of the amplitude r (mean power 1) summed on a fine grid
r = linspace(0, 1, 20001);  dr = r(2) - r(1);
for KdB = [-Inf 6 12]                % -Inf dB is K = 0: Rayleigh fading
    K = 10^(KdB/10);
    pdf = 2*(K+1)*r.*exp(-K - (K+1)*r.^2) .* besseli(0, 2*r*sqrt(K*(K+1)));
    cdf = cumsum(pdf)*dr;            % P(amplitude below r)
    x = interp1(cdf, r.^2, 0.01);    % power exceeded 99 % of the time
    name = sprintf('K = %g dB', KdB);
    if isinf(KdB), name = 'Rayleigh'; end
    fprintf('%-9s   M = %4.1f dB\\n', name, -10*log10(x))
    semilogy(10*log10(r(2:end).^2), cdf(2:end), 'LineWidth', 1.5, 'DisplayName', name)
    hold on
end
yline(0.01, '--', 'HandleVisibility', 'off'), hold off, grid on, xlim([-30 0]), legend
xlabel('power over its mean (dB)'), ylabel('P(power below)')`,
  py:`import numpy as np
import matplotlib.pyplot as plt

# Margin for 99 % in Rician fading: the 1 % point of the power, from the
# Rician pdf of the amplitude r (mean power 1) summed on a fine grid
r = np.linspace(0, 1, 20001); dr = r[1] - r[0]
for KdB in [-np.inf, 6, 12]:         # -inf dB is K = 0: Rayleigh fading
    K = 10**(KdB/10)
    pdf = 2*(K+1)*r*np.exp(-K - (K+1)*r**2) * np.i0(2*r*np.sqrt(K*(K+1)))
    cdf = np.cumsum(pdf)*dr          # P(amplitude below r)
    x = np.interp(0.01, cdf, r**2)   # power exceeded 99 % of the time
    name = 'Rayleigh' if np.isinf(KdB) else f'K = {KdB:g} dB'
    print(f'{name:9s}   M = {-10*np.log10(x):4.1f} dB')
    plt.plot(10*np.log10(r[1:]**2), cdf[1:], linewidth=1.5, label=name)
plt.axhline(0.01, linestyle='--')
plt.xlabel('power over its mean (dB)'); plt.ylabel('P(power below)')
plt.xlim(-30, 0); plt.yscale('log'); plt.legend(); plt.grid(True)
plt.show()`},

/* -------------------------------------------------------------- 2.2 ---- */
'dop-shift': {
  title:'Doppler shift and speed',
  what:'A receiver at speed $v$ sees a maximum Doppler shift $f_D=v/\\lambda$, with $\\lambda$ the wavelength. The channel holds for a coherence time $T_c\\approx1/f_D$, and the program prints both at $2$ GHz for four speeds.',
  try:'Change the carrier to $28$ GHz. Predict $f_D$ at $108$ km/h.',
  out:'v =   3 km/h   fD =    5.6 Hz   Tc =  180.0 ms\nv =  50 km/h   fD =   92.6 Hz   Tc =   10.8 ms\nv = 108 km/h   fD =  200.0 Hz   Tc =    5.0 ms\nv = 300 km/h   fD =  555.6 Hz   Tc =    1.8 ms',
  m:`% Maximum Doppler shift f_D = v/lambda and coherence time T_c = 1/f_D at 2 GHz
lam = 3e8/2e9;                       % wavelength (m)
for kmh = [3 50 108 300]
    v = kmh/3.6;                     % speed (m/s)
    fD = v/lam;                      % maximum Doppler shift (Hz)
    fprintf('v = %3d km/h   fD = %6.1f Hz   Tc = %6.1f ms\\n', kmh, fD, 1000/fD)
end

v = linspace(1, 350, 300)/3.6;       % speed (m/s)
semilogy(3.6*v, v*0.9e9/3e8, 3.6*v, v*2e9/3e8, 3.6*v, v*28e9/3e8, 'LineWidth', 1.5)
legend('0.9 GHz', '2 GHz', '28 GHz'), grid on
xlabel('speed (km/h)'), ylabel('f_D (Hz)')`,
  py:`import numpy as np
import matplotlib.pyplot as plt

# Maximum Doppler shift f_D = v/lambda and coherence time T_c = 1/f_D at 2 GHz
lam = 3e8 / 2e9                      # wavelength (m)
for kmh in [3, 50, 108, 300]:
    v = kmh / 3.6                    # speed (m/s)
    fD = v / lam                     # maximum Doppler shift (Hz)
    print(f'v = {kmh:3d} km/h   fD = {fD:6.1f} Hz   Tc = {1000/fD:6.1f} ms')

v = np.linspace(1, 350, 300) / 3.6   # speed (m/s)
for f in [0.9e9, 2e9, 28e9]:
    plt.plot(3.6*v, v*f/3e8, linewidth=1.5, label=f'{f/1e9:g} GHz')
plt.xlabel('speed (km/h)'); plt.ylabel(r'$f_D$ (Hz)')
plt.yscale('log'); plt.legend(); plt.grid(True, which='both')
plt.show()`},

'dop-packet': {
  title:'Packets against the coherence time',
  what:'A car at $50$ km/h uses a $900$ MHz network. The program prints the Doppler shift $f_D$ and the coherence time $T_c$, then compares a $1$ ms packet and a $100$ ms burst with $T_c$.',
  try:'Set the speed to $120$ km/h. Predict whether the packet still sees one channel.',
  out:'fD = 41.7 Hz   Tc = 24.0 ms\nT =   1.0 ms   T/Tc = 0.04\nT = 100.0 ms   T/Tc = 4.17',
  m:`% Compare a packet and a burst with the coherence time T_c = 1/f_D
v = 50/3.6;                          % 50 km/h in m/s
lam = 3e8/900e6;                     % wavelength at 900 MHz (m)
fD = v/lam;                          % maximum Doppler shift (Hz)
Tc = 1/fD;                           % coherence time (s)
fprintf('fD = %.1f Hz   Tc = %.1f ms\\n', fD, 1000*Tc)
for T = [1e-3 100e-3]                % packet and burst lengths (s)
    fprintf('T = %5.1f ms   T/Tc = %.2f\\n', 1000*T, T/Tc)
end

kmh = linspace(1, 150, 300);         % speed (km/h)
semilogy(kmh, 1000*lam./(kmh/3.6), 'LineWidth', 1.5), hold on
yline(1, '--'), yline(100, ':'), hold off, grid on
xlabel('speed (km/h)'), ylabel('T_c (ms)')`,
  py:`import numpy as np
import matplotlib.pyplot as plt

# Compare a packet and a burst with the coherence time T_c = 1/f_D
v = 50 / 3.6                         # 50 km/h in m/s
lam = 3e8 / 900e6                    # wavelength at 900 MHz (m)
fD = v / lam                         # maximum Doppler shift (Hz)
Tc = 1 / fD                          # coherence time (s)
print(f'fD = {fD:.1f} Hz   Tc = {1000*Tc:.1f} ms')
for T in [1e-3, 100e-3]:             # packet and burst lengths (s)
    print(f'T = {1000*T:5.1f} ms   T/Tc = {T/Tc:.2f}')

kmh = np.linspace(1, 150, 300)       # speed (km/h)
plt.semilogy(kmh, 1000*lam/(kmh/3.6), linewidth=1.5)
plt.axhline(1, linestyle='--'); plt.axhline(100, linestyle=':')
plt.xlabel('speed (km/h)'); plt.ylabel(r'$T_c$ (ms)')
plt.grid(True, which='both')
plt.show()`},

'dop-corr': {
  title:'Correlation of the channel in time',
  what:'When scattered waves arrive uniformly from all directions, the gain after a delay $\\tau$ has correlation $\\rho(\\tau)=J_0(2\\pi f_D\\tau)$, with $J_0$ the Bessel function of order zero. The program prints where $\\rho$ falls to $0.5$ and to $0$ for $f_D=80$ Hz.',
  try:'Set $f_D=160$ Hz. Predict the delay at which $\\rho$ first reaches $0$.',
  out:'rho = 0.5 at tau = 0.242/fD = 3.03 ms\nrho = 0.0 at tau = 0.383/fD = 4.78 ms',
  m:`% Correlation of the channel gain after a delay tau: J0(2 pi fD tau), with J0
% from its integral (1/pi) * integral of cos(x sin(theta)) over theta in [0, pi]
fD = 80;                             % maximum Doppler shift (Hz)
tau = linspace(0, 1.6/fD, 2001);     % delay (s), past the first zero
th = ((0:999) + 0.5)*pi/1000;        % midpoints on [0, pi]
rho = mean(cos(2*pi*fD*tau(:)*sin(th)), 2);
for level = [0.5 0]
    i = find(rho < level, 1);        % first sample below the level
    t = interp1(rho([i i-1]), tau([i i-1]), level);   % crossing time (s)
    fprintf('rho = %.1f at tau = %.3f/fD = %.2f ms\\n', level, t*fD, 1000*t)
end

plot(1000*tau, rho, 'LineWidth', 1.5), hold on
yline(0), hold off, grid on
xlabel('\\tau (ms)'), ylabel('\\rho(\\tau)')`,
  py:`import numpy as np
import matplotlib.pyplot as plt

# Correlation of the channel gain after a delay tau: J0(2 pi fD tau), with J0
# from its integral (1/pi) * integral of cos(x sin(theta)) over theta in [0, pi]
fD = 80                              # maximum Doppler shift (Hz)
tau = np.linspace(0, 1.6/fD, 2001)   # delay (s), past the first zero
th = (np.arange(1000) + 0.5) * np.pi / 1000   # midpoints on [0, pi]
rho = np.cos(np.outer(2*np.pi*fD*tau, np.sin(th))).mean(axis=1)
for level in [0.5, 0]:
    i = np.argmax(rho < level)       # first sample below the level
    t = np.interp(level, rho[[i, i-1]], tau[[i, i-1]])   # crossing time (s)
    print(f'rho = {level:.1f} at tau = {t*fD:.3f}/fD = {1000*t:.2f} ms')

plt.plot(1000*tau, rho, linewidth=1.5)
plt.axhline(0, linewidth=0.8)
plt.xlabel(r'$\\tau$ (ms)'); plt.ylabel(r'$\\rho(\\tau)$')
plt.grid(True)
plt.show()`},

/* -------------------------------------------------------------- 2.3 ---- */
'delay-pdp': {
  title:'Delay spread of a three-path channel',
  what:'The paths arrive at $0$, $0.8$ and $2.65\\;\\mu$s with powers $0$, $-3$ and $-6$ dB. The program prints the mean delay, the RMS delay spread $\\sigma_\\tau$ and the coherence bandwidth $B_c\\approx1/\\sigma_\\tau$.',
  try:'Move the last path to $5\\;\\mu$s. Predict whether $B_c$ rises or falls.',
  out:'weights = 0.571 0.286 0.143\nmean delay = 0.609 us   rms spread = 0.905 us\nBc = 1/rms = 1.10 MHz',
  m:`% Mean delay, RMS delay spread and coherence bandwidth of a three-path channel
tau = [0 0.8 2.65];                  % path delays (us)
P = 10.^([0 -3 -6]/10);              % path powers (linear)
p = P/sum(P);                        % power weights
mu = sum(p.*tau);                    % mean delay (us)
s = sqrt(sum(p.*tau.^2) - mu^2);     % RMS delay spread (us)
fprintf('weights = %.3f %.3f %.3f\\n', p)
fprintf('mean delay = %.3f us   rms spread = %.3f us\\n', mu, s)
fprintf('Bc = 1/rms = %.2f MHz\\n', 1/s)

stem(tau, 10*log10(P), 'filled', 'BaseValue', -10), hold on
xline(mu, '--'), hold off, grid on   % mean delay
xlabel('\\tau (\\mus)'), ylabel('power (dB)')`,
  py:`import numpy as np
import matplotlib.pyplot as plt

# Mean delay, RMS delay spread and coherence bandwidth of a three-path channel
tau = np.array([0, 0.8, 2.65])       # path delays (us)
P = 10**(np.array([0, -3, -6])/10)   # path powers (linear)
p = P / P.sum()                      # power weights
mu = np.sum(p*tau)                   # mean delay (us)
s = np.sqrt(np.sum(p*tau**2) - mu**2)    # RMS delay spread (us)
print(f'weights = {p[0]:.3f} {p[1]:.3f} {p[2]:.3f}')
print(f'mean delay = {mu:.3f} us   rms spread = {s:.3f} us')
print(f'Bc = 1/rms = {1/s:.2f} MHz')

plt.stem(tau, 10*np.log10(P), bottom=-10)
plt.axvline(mu, linestyle='--')      # mean delay
plt.xlabel(r'$\\tau$ ($\\mu$s)'); plt.ylabel('power (dB)')
plt.grid(True)
plt.show()`},

'delay-class': {
  title:'Flat or frequency-selective',
  what:'As a rule of thumb, a signal of bandwidth $B$ sees flat fading for $B/B_c\\le0.2$ and selective fading for $B/B_c\\ge5$. The program classifies three systems in an office ($\\sigma_\\tau=50$ ns) and on a street ($\\sigma_\\tau=1\\;\\mu$s).',
  try:'Add a $100$ MHz system. Predict its class in the office.',
  out:'office   B =  0.2 MHz   B/Bc =  0.01   flat\noffice   B =  5.0 MHz   B/Bc =  0.25   borderline\noffice   B = 20.0 MHz   B/Bc =  1.00   borderline\nstreet   B =  0.2 MHz   B/Bc =  0.20   flat\nstreet   B =  5.0 MHz   B/Bc =  5.00   selective\nstreet   B = 20.0 MHz   B/Bc = 20.00   selective',
  m:`% Flat or selective: compare the signal bandwidth B with Bc = 1/sigma_tau.
% B/Bc <= 0.2 is flat, B/Bc >= 5 is selective, in between is borderline.
B = [0.2e6 5e6 20e6];                % signal bandwidths (Hz)
places = {'office', 'street'};  s = [50e-9 1e-6];   % RMS delay spreads (s)
for k = 1:2
    for b = B
        q = b*s(k);                  % B/Bc with Bc = 1/s
        kind = 'borderline';
        if q <= 0.2, kind = 'flat'; end
        if q >= 5, kind = 'selective'; end
        fprintf('%s   B = %4.1f MHz   B/Bc = %5.2f   %s\\n', places{k}, b/1e6, q, kind)
    end
end

loglog(B/1e6, B*s(1), 'o-', B/1e6, B*s(2), 's-'), hold on
yline(0.2, '--'), yline(5, '--'), hold off, grid on, legend(places)
xlabel('B (MHz)'), ylabel('B/B_c')`,
  py:`import numpy as np
import matplotlib.pyplot as plt

# Flat or selective: compare the signal bandwidth B with Bc = 1/sigma_tau.
# B/Bc <= 0.2 is flat, B/Bc >= 5 is selective, in between is borderline.
B = np.array([0.2e6, 5e6, 20e6])     # signal bandwidths (Hz)
for place, s in [('office', 50e-9), ('street', 1e-6)]:
    Bc = 1 / s                       # coherence bandwidth (Hz)
    for b in B:
        q = b / Bc
        kind = 'flat' if q <= 0.2 else ('selective' if q >= 5 else 'borderline')
        print(f'{place}   B = {b/1e6:4.1f} MHz   B/Bc = {q:5.2f}   {kind}')

plt.loglog(B/1e6, B*50e-9, 'o-', label='office')
plt.loglog(B/1e6, B*1e-6, 's-', label='street')
plt.axhline(0.2, linestyle='--'); plt.axhline(5, linestyle='--')
plt.xlabel(r'$B$ (MHz)'); plt.ylabel(r'$B/B_c$'); plt.legend(); plt.grid(True)
plt.show()`},

'delay-freq': {
  title:'The response of a selective channel',
  what:'Path $i$ arrives with amplitude $a_i$ after a delay $\\tau_i$, so the channel response is $H(f)=\\sum_i a_ie^{-j2\\pi f\\tau_i}$. The program prints how much $|H(f)|$ varies over a $0.2$ MHz band and over a $6$ MHz band.',
  try:'Widen the narrow band to $4.4$ to $5.4$ MHz, about the same centre. Predict whether the spread stays near $2$ dB.',
  out:'B = 0.2 MHz   gain spread =  2.1 dB\nB = 6.0 MHz   gain spread = 35.9 dB',
  m:`% Frequency response of the three-path channel: |H(f)| = |sum a_i e^(-j 2 pi f tau_i)|
tau = [0 0.8 2.65]*1e-6;             % path delays (s)
a = 10.^([0 -3 -6]/20);              % path amplitudes
f = linspace(0, 8e6, 8001);          % frequency (Hz)
HdB = 20*log10(abs(exp(-2j*pi*f(:)*tau) * a(:)));
bands = [4.8e6 5.0e6; 1e6 7e6];      % a 0.2 MHz and a 6 MHz band
for k = 1:2
    band = HdB(f >= bands(k,1) & f <= bands(k,2));
    g = max(band) - min(band);       % gain spread over the band (dB)
    fprintf('B = %3.1f MHz   gain spread = %4.1f dB\\n', diff(bands(k,:))/1e6, g)
end

plot(f/1e6, HdB, 'LineWidth', 1.5), hold on
xline(bands(1,:)/1e6, '--'), hold off, grid on   % the narrow band
xlabel('f (MHz)'), ylabel('|H(f)| (dB)')`,
  py:`import numpy as np
import matplotlib.pyplot as plt

# Frequency response of the three-path channel: |H(f)| = |sum a_i e^(-j 2 pi f tau_i)|
tau = np.array([0, 0.8, 2.65]) * 1e-6    # path delays (s)
a = 10**(np.array([0, -3, -6])/20)       # path amplitudes
f = np.linspace(0, 8e6, 8001)            # frequency (Hz)
HdB = 20*np.log10(np.abs(np.exp(-2j*np.pi*np.outer(f, tau)) @ a))
bands = [(4.8e6, 5.0e6), (1e6, 7e6)]     # a 0.2 MHz and a 6 MHz band
for lo, hi in bands:
    band = HdB[(f >= lo) & (f <= hi)]
    g = band.max() - band.min()          # gain spread over the band (dB)
    print(f'B = {(hi - lo)/1e6:3.1f} MHz   gain spread = {g:4.1f} dB')

plt.plot(f/1e6, HdB, linewidth=1.5)
for edge in bands[0]:                    # the narrow band
    plt.axvline(edge/1e6, linestyle='--')
plt.xlabel(r'$f$ (MHz)'); plt.ylabel(r'$|H(f)|$ (dB)')
plt.grid(True)
plt.show()`}

};
