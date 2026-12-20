/* ==========================================================================
   Code for Module 6: programs in MATLAB and Python
   One entry a program, keyed by a short name. Each program draws a figure
   from the section and prints the numbers the section computes, with the
   same wording in both languages, so `out` is one text for both. MATLAB uses
   no toolbox; Python uses NumPy and Matplotlib only. No program draws a
   random number.
   `title`, `what` and `try` are student text and go through md(); the code
   is plain text. A section closes with a code page (`CODE_BANKS_M6`) that
   pages through its programs.
   verify/code_check.py runs every entry in both languages and compares what
   it prints with `out`.
   ========================================================================== */
const CODE_BANKS_M6 = {
  'm6-code-reuse':  ['reuse-sir', 'reuse-minn', 'reuse-sector'],
  'm6-code-erlang': ['erl-recur', 'erl-channels', 'erl-pool'],
  'm6-code-beam':   ['beam-array', 'beam-width', 'beam-steer']
};

const CODE_M6 = {
/* -------------------------------------------------------------- 6.1 ---- */
'reuse-sir': {
  title:'SIR for four cluster sizes',
  what:'Six equal interferers give a signal-to-interference ratio $\\text{SIR}=(D/R)^n/6$ at the cell edge, with path-loss exponent $n$ and reuse distance $D$ over cell radius $R$. The program prints $D/R=\\sqrt{3N}$ and the SIR for four cluster sizes $N$ at $n=4$.',
  try:'Set $n=3$. Predict whether any of the four cluster sizes still reaches $18$ dB.',
  out:'N =  3   D/R = 3.00   SIR = 11.3 dB\nN =  4   D/R = 3.46   SIR = 13.8 dB\nN =  7   D/R = 4.58   SIR = 18.7 dB\nN = 12   D/R = 6.00   SIR = 23.3 dB',
  m:`% Cell-edge SIR with six equal interferers: SIR = (D/R)^n / 6, D/R = sqrt(3N)
n = 4;                               % path-loss exponent
N = [3 4 7 12];                      % cluster sizes
DR = sqrt(3*N);                      % reuse ratio D/R
sir = 10*log10(DR.^n/6);             % SIR at the cell edge (dB)
for k = 1:numel(N)
    fprintf('N = %2d   D/R = %4.2f   SIR = %4.1f dB\\n', N(k), DR(k), sir(k))
end

bar(N, sir, 'HandleVisibility', 'off'), hold on
yline(18, '--', 'DisplayName', '18 dB target'), hold off, grid on
xticks(N), legend
xlabel('cluster size N'), ylabel('SIR (dB)')`,
  py:`import numpy as np
import matplotlib.pyplot as plt

# Cell-edge SIR with six equal interferers: SIR = (D/R)^n / 6, D/R = sqrt(3N)
n = 4                                # path-loss exponent
N = np.array([3, 4, 7, 12])          # cluster sizes
DR = np.sqrt(3*N)                    # reuse ratio D/R
sir = 10*np.log10(DR**n/6)           # SIR at the cell edge (dB)
for k in range(len(N)):
    print(f'N = {N[k]:2d}   D/R = {DR[k]:4.2f}   SIR = {sir[k]:4.1f} dB')

plt.bar(N, sir)
plt.axhline(18, linestyle='--', label='18 dB target')
plt.xticks(N); plt.legend(); plt.grid(True)
plt.xlabel(r'cluster size $N$'); plt.ylabel('SIR (dB)')
plt.show()`},

'reuse-minn': {
  title:'Choose the cluster size',
  what:'A hexagonal plan with target signal-to-interference ratio $\\text{SIR}_0$ (a plain ratio) needs $N\\ge(6\\,\\text{SIR}_0)^{2/n}/3$ for path-loss exponent $n$ and cluster size $N$. The program rounds up to an allowed size, then prints its SIR and the carriers of one cell out of $124$.',
  try:'Change the target to $9$ dB. Predict the cluster size at $n=4$.',
  out:'n = 4   Nmin =  6.49   N =  7   SIR = 18.7 dB   carriers = 17\nn = 3   Nmin = 17.44   N = 19   SIR = 18.6 dB   carriers =  6',
  m:`% Smallest allowed cluster size for a target SIR: N >= (6 SIR0)^(2/n) / 3
target = 18;                         % required SIR (dB)
allowed = [1 3 4 7 9 12 13 16 19 21];    % sizes a hexagonal plan allows
Nc = linspace(1, max(allowed), 200); % cluster size axis for the plot
for n = [4 3]                        % path-loss exponents
    Nmin = (6*10^(target/10))^(2/n)/3;   % smallest N, a real number
    N = allowed(find(allowed >= Nmin, 1));   % next allowed size
    sir = 10*log10((3*N)^(n/2)/6);   % SIR with that size (dB)
    fprintf('n = %d   Nmin = %5.2f   N = %2d   SIR = %4.1f dB   carriers = %2d\\n', ...
            n, Nmin, N, sir, floor(124/N))
    h = plot(Nc, 10*log10((3*Nc).^(n/2)/6), 'DisplayName', sprintf('n = %d', n));
    hold on, plot(N, sir, 'o', 'Color', h.Color, 'HandleVisibility', 'off')
end
yline(target, '--', 'HandleVisibility', 'off'), hold off, grid on, legend
xlabel('cluster size N'), ylabel('SIR (dB)')`,
  py:`import numpy as np
import matplotlib.pyplot as plt

# Smallest allowed cluster size for a target SIR: N >= (6 SIR0)^(2/n) / 3
target = 18                          # required SIR (dB)
allowed = np.array([1, 3, 4, 7, 9, 12, 13, 16, 19, 21])   # sizes a plan allows
Nc = np.linspace(1, allowed.max(), 200)   # cluster size axis for the plot
for n in [4, 3]:                     # path-loss exponents
    Nmin = (6*10**(target/10))**(2/n)/3   # smallest N, a real number
    N = allowed[allowed >= Nmin][0]  # next allowed size
    sir = 10*np.log10((3*N)**(n/2)/6)    # SIR with that size (dB)
    print(f'n = {n}   Nmin = {Nmin:5.2f}   N = {N:2d}   SIR = {sir:4.1f} dB   '
          f'carriers = {124//N:2d}')
    line, = plt.plot(Nc, 10*np.log10((3*Nc)**(n/2)/6), label=f'n = {n}')
    plt.plot(N, sir, 'o', color=line.get_color())
plt.axhline(target, linestyle='--')
plt.xlabel(r'cluster size $N$'); plt.ylabel('SIR (dB)'); plt.legend(); plt.grid(True)
plt.show()`},

'reuse-sector': {
  title:'Sectors allow a smaller cluster',
  what:'Sectoring cuts the interferers from six to $I=2$ for $120^\\circ$ sectors, so $\\text{SIR}=(3N)^{n/2}/I$ for cluster size $N$ and path-loss exponent $n$. The program compares three sites with $S$ sectors each and prints the SIR and the carriers per site, out of $124$.',
  try:'Change the last site to $60^\\circ$ sectors, with $S=6$ and $I=1$. Predict the new SIR.',
  out:'omni     N = 7   SIR = 18.7 dB   carriers/site = 17\nomni     N = 4   SIR = 13.8 dB   carriers/site = 31\nsectors  N = 4   SIR = 18.6 dB   carriers/site = 30',
  m:`% Sectors leave fewer interferers: SIR = (3N)^(n/2) / I, with n = 4
n = 4;                               % path-loss exponent
N = [7 4 4];                         % cluster sizes (sites)
I = [6 6 2];                         % first-tier interferers
S = [1 1 3];                         % sectors per site
kind = {'omni', 'omni', 'sectors'};
sir = zeros(size(N));  names = cell(size(N));
for k = 1:numel(N)
    sir(k) = 10*log10((3*N(k))^(n/2)/I(k));      % SIR at the cell edge (dB)
    c = S(k)*floor(124/(N(k)*S(k)));             % carriers per site
    fprintf('%-8s N = %d   SIR = %4.1f dB   carriers/site = %2d\\n', ...
            kind{k}, N(k), sir(k), c)
    names{k} = sprintf('%s, N = %d', kind{k}, N(k));
end

bar(sir, 'HandleVisibility', 'off'), hold on
yline(18, '--', 'DisplayName', '18 dB target'), hold off, grid on
xticklabels(names), legend, ylabel('SIR (dB)')`,
  py:`import numpy as np
import matplotlib.pyplot as plt

# Sectors leave fewer interferers: SIR = (3N)^(n/2) / I, with n = 4
n = 4                                # path-loss exponent
N = [7, 4, 4]                        # cluster sizes (sites)
I = [6, 6, 2]                        # first-tier interferers
S = [1, 1, 3]                        # sectors per site
kind = ['omni', 'omni', 'sectors']
sir, names = [], []
for k in range(len(N)):
    sir.append(10*np.log10((3*N[k])**(n/2)/I[k]))    # SIR at the cell edge (dB)
    c = S[k]*(124//(N[k]*S[k]))                      # carriers per site
    print(f'{kind[k]:<8s} N = {N[k]}   SIR = {sir[k]:4.1f} dB   carriers/site = {c:2d}')
    names.append(f'{kind[k]}, N = {N[k]}')

plt.bar(names, sir)
plt.axhline(18, linestyle='--', label='18 dB target')
plt.legend(); plt.grid(True); plt.ylabel('SIR (dB)')
plt.show()`},

/* -------------------------------------------------------------- 6.2 ---- */
'erl-recur': {
  title:'The Erlang B recursion',
  what:'Offering $A$ erlangs to $C$ channels blocks a share $B(A,C)$ of the calls. The program builds $B$ from $B(A,C)=A\\,B(A,C-1)/(C+A\\,B(A,C-1))$, starting at $B(A,0)=1$, and prints four values.',
  try:'Set $A=4$. Predict whether $B(4,4)$ is above $0.3$.',
  out:'C =  1   B = 0.667\nC =  2   B = 0.400\nC =  3   B = 0.211\nC =  4   B = 0.095',
  m:`% Erlang B by the recursion B(A,0) = 1, B(A,C) = A B(A,C-1) / (C + A B(A,C-1))
A = 2;                               % offered traffic (E)
Cmax = 10;  B = zeros(1, Cmax);      % blocking for C = 1..Cmax
b = 1;                               % B(A,0)
for C = 1:Cmax
    b = A*b/(C + A*b);               % blocking with C channels
    B(C) = b;
end
for C = [1 2 3 4]
    fprintf('C = %2d   B = %5.3f\\n', C, B(C))
end

semilogy(1:Cmax, B, 'o-', 'LineWidth', 1.5), grid on
xlabel('channels C'), ylabel('blocking probability')`,
  py:`import numpy as np
import matplotlib.pyplot as plt

# Erlang B by the recursion B(A,0) = 1, B(A,C) = A B(A,C-1) / (C + A B(A,C-1))
A = 2                                # offered traffic (E)
Cmax = 10; B = np.zeros(Cmax)        # blocking for C = 1..Cmax
b = 1.0                              # B(A,0)
for C in range(1, Cmax + 1):
    b = A*b/(C + A*b)                # blocking with C channels
    B[C-1] = b
for C in [1, 2, 3, 4]:
    print(f'C = {C:2d}   B = {B[C-1]:5.3f}')

plt.semilogy(range(1, Cmax + 1), B, 'o-', linewidth=1.5)
plt.xlabel('channels $C$'); plt.ylabel('blocking probability')
plt.grid(True, which='both')
plt.show()`},

'erl-channels': {
  title:'Channels for a blocking target',
  what:'Offering $A=20$ erlangs (E) to $C$ channels blocks a share $B(A,C)$ of the calls, from the Erlang B recursion. The program finds the smallest $C$ with $B\\le2\\,\\%$ and prints the carried traffic $A(1-B)$ at that $C$ and at one channel fewer.',
  try:'Set the target to $0.01$. Predict the new $C$ to within one channel.',
  out:'B(20,27) = 2.68 %   carried = 19.46 E\nB(20,28) = 1.88 %   carried = 19.62 E\nsmallest C for 2 % blocking: 28',
  m:`% Channels for 20 E at 2 % blocking: raise C until the recursion meets the target
A = 20;  target = 0.02;              % offered traffic (E), allowed blocking
Cs = 1:60;  B = zeros(size(Cs));  b = 1;
for C = Cs
    b = A*b/(C + A*b);               % blocking with C channels
    B(C) = b;
end
Cn = find(B <= target, 1);           % smallest C that meets the target
for C = [Cn-1 Cn]
    fprintf('B(%g,%d) = %.2f %%   carried = %.2f E\\n', A, C, 100*B(C), A*(1 - B(C)))
end
fprintf('smallest C for %g %% blocking: %d\\n', 100*target, Cn)

semilogy(Cs, B, 'o-', 'LineWidth', 1.5), hold on
yline(target, '--'), hold off, grid on
xlim([Cn-8 Cn+8]), ylim([target/100 1])
xlabel('channels C'), ylabel('blocking probability')`,
  py:`import numpy as np
import matplotlib.pyplot as plt

# Channels for 20 E at 2 % blocking: raise C until the recursion meets the target
A = 20; target = 0.02                # offered traffic (E), allowed blocking
Cs = np.arange(1, 61); B = np.zeros(len(Cs)); b = 1.0
for C in Cs:
    b = A*b/(C + A*b)                # blocking with C channels
    B[C-1] = b
Cn = Cs[B <= target][0]              # smallest C that meets the target
for C in [Cn-1, Cn]:
    print(f'B({A:g},{C}) = {100*B[C-1]:.2f} %   carried = {A*(1 - B[C-1]):.2f} E')
print(f'smallest C for {100*target:g} % blocking: {Cn}')

plt.semilogy(Cs, B, 'o-', linewidth=1.5)
plt.axhline(target, linestyle='--'); plt.xlim(Cn-8, Cn+8); plt.ylim(target/100, 1)
plt.xlabel('channels $C$'); plt.ylabel('blocking probability')
plt.grid(True, which='both')
plt.show()`},

'erl-pool': {
  title:'The price of sectors',
  what:'At $1\\,\\%$ blocking, $C$ channels accept an offered traffic $A_{1\\%}(C)$, found by inverting the Erlang B recursion. The program compares one pool of $30$ channels with three sectors of $10$ channels and prints the loss.',
  try:'Use sectors of $5$ channels and a pool of $15$. Predict whether the loss is above $34\\,\\%$.',
  out:'30 channels in one pool:    20.337 E\n3 sectors of 10 channels:   13.384 E\nloss = 34.2 %',
  m:`% Traffic that C channels accept at 1 % blocking: invert the recursion on a grid
target = 0.01;                       % allowed blocking
Cs = [10 30];  Cmax = Cs(2);  k = Cs(2)/Cs(1);   % sector size, pool size, sectors
A = linspace(0.01, 100, 50000);      % offered traffic grid (E)
B = ones(size(A));  A1 = zeros(1, Cmax);
for C = 1:Cmax
    B = A.*B./(C + A.*B);            % blocking of C channels at every A
    A1(C) = interp1(B, A, target);   % traffic that gives the target
end
fprintf('%2d channels in one pool:    %6.3f E\\n', Cs(2), A1(Cs(2)))
fprintf('%d sectors of %d channels:   %6.3f E\\n', k, Cs(1), k*A1(Cs(1)))
fprintf('loss = %.1f %%\\n', 100*(1 - k*A1(Cs(1))/A1(Cs(2))))

plot(1:Cmax, A1, 'LineWidth', 1.5), hold on
plot(Cs(2), A1(Cs(2)), 'o', Cs(2), k*A1(Cs(1)), 's'), hold off, grid on
legend('traffic at the target', 'one pool', 'sectors', 'Location', 'northwest')
xlabel('channels C'), ylabel('offered traffic (E)')`,
  py:`import numpy as np
import matplotlib.pyplot as plt

# Traffic that C channels accept at 1 % blocking: invert the recursion on a grid
target = 0.01                        # allowed blocking
Cs = [10, 30]; Cmax = Cs[1]; k = Cs[1]//Cs[0]   # sector size, pool size, sectors
A = np.linspace(0.01, 100, 50000)    # offered traffic grid (E)
B = np.ones_like(A); A1 = np.zeros(Cmax)
for C in range(1, Cmax + 1):
    B = A*B/(C + A*B)                # blocking of C channels at every A
    A1[C-1] = np.interp(target, B, A)    # traffic that gives the target
print(f'{Cs[1]:2d} channels in one pool:    {A1[Cs[1]-1]:6.3f} E')
print(f'{k} sectors of {Cs[0]} channels:   {k*A1[Cs[0]-1]:6.3f} E')
print(f'loss = {100*(1 - k*A1[Cs[0]-1]/A1[Cs[1]-1]):.1f} %')

plt.plot(range(1, Cmax + 1), A1, linewidth=1.5, label='traffic at the target')
plt.plot(Cs[1], A1[Cs[1]-1], 'o', label='one pool')
plt.plot(Cs[1], k*A1[Cs[0]-1], 's', label='sectors')
plt.xlabel('channels $C$'); plt.ylabel('offered traffic (E)')
plt.legend(loc='upper left'); plt.grid(True)
plt.show()`},

/* -------------------------------------------------------------- 6.3 ---- */
'beam-array': {
  title:'An array against the millimetre-wave loss',
  what:'Moving a link from carrier $f_1$ to carrier $f_2$ adds $20\\log_{10}(f_2/f_1)$ dB of free-space loss, while $N$ antennas in phase give $10\\log_{10}N$ dB of gain. The program prints the loss for $3.5$ to $28$ GHz, the gain of three arrays and the smallest $N$ that cancels the loss.',
  try:'Set $f_2=60$ GHz. Predict the smallest number of elements that cancels the loss.',
  out:'extra loss = 18.06 dB\nN =  16   array gain = 12.04 dB\nN =  64   array gain = 18.06 dB\nN = 128   array gain = 21.07 dB\nelements that cancel the loss: 64',
  m:`% Moving from f1 to f2 adds 20 log10(f2/f1) dB of free-space loss; N elements in
% phase give 10 log10(N) dB in the beam, so N = (f2/f1)^2 cancels the loss
f1 = 3.5;  f2 = 28;                  % carrier frequencies (GHz)
extra = 20*log10(f2/f1);             % extra free-space loss (dB)
fprintf('extra loss = %.2f dB\\n', extra)
for N = [16 64 128]
    fprintf('N = %3d   array gain = %5.2f dB\\n', N, 10*log10(N))
end
fprintf('elements that cancel the loss: %d\\n', ceil((f2/f1)^2))

N = logspace(0, ceil(log10(2*(f2/f1)^2)), 200);   % number of elements
semilogx(N, 10*log10(N), 'LineWidth', 1.5, 'DisplayName', 'array gain'), hold on
yline(extra, '--', 'DisplayName', 'extra loss'), hold off, grid on, legend
xlabel('elements N'), ylabel('dB')`,
  py:`import numpy as np
import matplotlib.pyplot as plt

# Moving from f1 to f2 adds 20 log10(f2/f1) dB of free-space loss; N elements in
# phase give 10 log10(N) dB in the beam, so N = (f2/f1)^2 cancels the loss
f1, f2 = 3.5, 28                     # carrier frequencies (GHz)
extra = 20*np.log10(f2/f1)           # extra free-space loss (dB)
print(f'extra loss = {extra:.2f} dB')
for N in [16, 64, 128]:
    print(f'N = {N:3d}   array gain = {10*np.log10(N):5.2f} dB')
print(f'elements that cancel the loss: {int(np.ceil((f2/f1)**2))}')

N = np.logspace(0, np.ceil(np.log10(2*(f2/f1)**2)), 200)   # number of elements
plt.semilogx(N, 10*np.log10(N), linewidth=1.5, label='array gain')
plt.axhline(extra, linestyle='--', label='extra loss')
plt.xlabel('elements $N$'); plt.ylabel('dB')
plt.legend(); plt.grid(True, which='both')
plt.show()`},

'beam-width': {
  title:'Beam width against the number of elements',
  what:'An $N$-element line with half-wavelength spacing has power pattern $|\\sum_{k=0}^{N-1}e^{jk\\psi}|^2/N^2$, with $\\psi=\\pi\\sin\\theta$ and $\\theta$ the angle from broadside. The program finds the half-power width for four $N$ and compares it with $2\\arcsin(0.886/N)$.',
  try:'Add $32$ to the list of $N$. Predict whether its width is about half that of $N=16$.',
  out:'N =  4   width = 26.3 deg   estimate = 25.6 deg\nN =  8   width = 12.8 deg   estimate = 12.7 deg\nN = 16   width =  6.4 deg   estimate =  6.3 deg\nN = 64   width =  1.6 deg   estimate =  1.6 deg',
  m:`% Half-power width of an N-element line, spacing lambda/2: width = 2 theta_half
th = linspace(0, 45, 9001);          % angle from broadside (deg)
psi = pi*sind(th);                   % phase step between neighbours
Ns = [4 8 16 64];                    % numbers of elements
w = zeros(size(Ns));                 % half-power widths (deg)
for k = 1:numel(Ns)
    N = Ns(k);
    p = abs(sum(exp(1j*(0:N-1)'*psi), 1)).^2/N^2;    % power pattern, peak 1
    i = find(p < 0.5, 1);            % first sample below half power
    w(k) = 2*interp1(p([i i-1]), th([i i-1]), 0.5);  % width (deg)
    fprintf('N = %2d   width = %4.1f deg   estimate = %4.1f deg\\n', ...
            N, w(k), 2*asind(0.886/N))
    plot(th, p, 'DisplayName', sprintf('N = %d', N)), hold on
end
yline(0.5, '--', 'HandleVisibility', 'off'), hold off, grid on, legend
xlim([0 1.5*max(w)]), xlabel('angle (deg)'), ylabel('power pattern')`,
  py:`import numpy as np
import matplotlib.pyplot as plt

# Half-power width of an N-element line, spacing lambda/2: width = 2 theta_half
th = np.linspace(0, 45, 9001)        # angle from broadside (deg)
psi = np.pi*np.sin(np.radians(th))   # phase step between neighbours
Ns = [4, 8, 16, 64]                  # numbers of elements
w = []                               # half-power widths (deg)
for N in Ns:
    p = np.abs(np.exp(1j*np.outer(np.arange(N), psi)).sum(axis=0))**2/N**2   # peak 1
    i = np.argmax(p < 0.5)           # first sample below half power
    w.append(2*np.interp(0.5, p[[i, i-1]], th[[i, i-1]]))    # width (deg)
    print(f'N = {N:2d}   width = {w[-1]:4.1f} deg   '
          f'estimate = {2*np.degrees(np.arcsin(0.886/N)):4.1f} deg')
    plt.plot(th, p, label=f'N = {N}')
plt.axhline(0.5, linestyle='--'); plt.xlim(0, 1.5*max(w))
plt.xlabel('angle (deg)'); plt.ylabel('power pattern')
plt.legend(); plt.grid(True)
plt.show()`},

'beam-steer': {
  title:'A steered beam widens',
  what:'An $N$-element half-wavelength line steered to $\\theta_0$ has phase step $\\psi=\\pi(\\sin\\theta-\\sin\\theta_0)$ at angle $\\theta$, and a half-power width of about $1.772/(N\\cos\\theta_0)$ rad. The program computes the width for $N=8$ at three steering angles.',
  try:'Change $N$ to $16$. Predict the width at $60^\\circ$ to within $2^\\circ$.',
  out:'steer =  0 deg   width = 12.8 deg   estimate = 12.7 deg\nsteer = 25 deg   width = 14.2 deg   estimate = 14.0 deg\nsteer = 60 deg   width = 28.8 deg   estimate = 25.4 deg',
  m:`% Half-power width of an N-element line steered to theta0: psi = pi (sin(th) - sin(th0))
N = 8;  steer = [0 25 60];           % elements, steering angles (deg)
th = linspace(-90, 90, 36001);       % angle from broadside (deg)
for k = 1:numel(steer)
    psi = pi*(sind(th) - sind(steer(k)));            % phase step between neighbours
    p = abs(sum(exp(1j*(0:N-1)'*psi), 1)).^2/N^2;    % power pattern, peak 1
    i0 = find(p == max(p), 1);       % the beam peak
    ir = i0 - 1 + find(p(i0:end) < 0.5, 1);     % first sample below half power, right
    il = i0 + 1 - find(p(i0:-1:1) < 0.5, 1);         % and on the left
    r = interp1(p([ir ir-1]), th([ir ir-1]), 0.5);   % right half-power angle
    l = interp1(p([il il+1]), th([il il+1]), 0.5);   % left half-power angle
    fprintf('steer = %2d deg   width = %4.1f deg   estimate = %4.1f deg\\n', ...
            steer(k), r - l, (180/pi)*1.772/(N*cosd(steer(k))))
    plot(th, p, 'DisplayName', sprintf('%g deg', steer(k))), hold on
end
hold off, grid on, legend, xlim([-90 90])
xlabel('angle (deg)'), ylabel('power pattern')`,
  py:`import numpy as np
import matplotlib.pyplot as plt

# Half-power width of an N-element line steered to theta0: psi = pi (sin(th) - sin(th0))
N = 8; steer = [0, 25, 60]           # elements, steering angles (deg)
th = np.linspace(-90, 90, 36001)     # angle from broadside (deg)
for s in steer:
    psi = np.pi*(np.sin(np.radians(th)) - np.sin(np.radians(s)))   # phase step
    p = np.abs(np.exp(1j*np.outer(np.arange(N), psi)).sum(axis=0))**2/N**2   # peak 1
    i0 = np.argmax(p)                # the beam peak
    ir = i0 + np.argmax(p[i0:] < 0.5)        # first sample below half power, right
    il = i0 - np.argmax(p[i0::-1] < 0.5)     # and on the left
    r = np.interp(0.5, p[[ir, ir-1]], th[[ir, ir-1]])    # right half-power angle
    l = np.interp(0.5, p[[il, il+1]], th[[il, il+1]])    # left half-power angle
    print(f'steer = {s:2d} deg   width = {r - l:4.1f} deg   '
          f'estimate = {np.degrees(1.772/(N*np.cos(np.radians(s)))):4.1f} deg')
    plt.plot(th, p, label=f'{s:g} deg')
plt.xlim(-90, 90); plt.xlabel('angle (deg)'); plt.ylabel('power pattern')
plt.legend(); plt.grid(True)
plt.show()`}

};
